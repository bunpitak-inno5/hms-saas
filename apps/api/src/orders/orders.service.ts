import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { Order, OrderStatus } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Product } from '../products/product.entity';
import { Checkin } from '../checkins/checkin.entity';
import { StockMovementsService } from '../stock-movements/stock-movements.service';
import { StockMovementType, StockMovementReason } from '../../../../packages/shared/src';
import { it } from 'node:test';

@Injectable()
export class OrdersService extends BaseService<Order> {
    constructor(
        @InjectRepository(Order) private orderRepo: Repository<Order>,
        @InjectRepository(OrderItem) private orderItemRepo: Repository<OrderItem>,
        @InjectRepository(Product) private productRepo: Repository<Product>,
        @InjectRepository(Checkin) private checkinRepo: Repository<Checkin>,
        private stockMovementsService: StockMovementsService,
    ) {
        super(orderRepo);
    }

    async createOrder(hotelId: string, dto: {
        roomId: string;
        checkinId?: string;
        isCheckout?: boolean;
        items: Array<{
            productId?: string;
            name?: string; // If manual
            quantity: number;
            price?: number; // Optional override
            type?: string;
        }>;
        notes?: string;
        createBy: string;
    }): Promise<Order> {
        // If checkinId is not provided, try to find the active checkin for the room
        let checkinId = dto.checkinId;
        if (!checkinId) {
            const activeCheckin = await this.checkinRepo.findOne({
                where: { roomId: dto.roomId },
                order: { createdAt: 'DESC' }
            });

            // Only link if checkin exists and checkout time is in the future (or reasonable recent past)
            // For now, we just link the latest checkin if it exists, assuming orders are created for current guests
            if (activeCheckin) {
                checkinId = activeCheckin.id;
            }
        }

        // Try to find an existing PENDING order for this checkin
        let order: Order | null = null;

        if (checkinId) {
            order = await this.orderRepo.findOne({
                where: {
                    roomId: dto.roomId,
                    checkinId: checkinId,
                    status: OrderStatus.PENDING
                },
                relations: ['items']
            });
        } else {
            // If no checkin, try to find any pending order for the room (fallback)
            order = await this.orderRepo.findOne({
                where: {
                    roomId: dto.roomId,
                    status: OrderStatus.PENDING
                },
                relations: ['items']
            });
        }

        if (!order) {
            order = this.orderRepo.create({
                hotelId,
                roomId: dto.roomId,
                checkinId: checkinId,
                status: OrderStatus.PENDING,
                notes: dto.notes,
                items: []
            });
        } else {
            // Append notes
            if (dto.notes) {
                order.notes = order.notes ? `${order.notes}\n${dto.notes}` : dto.notes;
            }
        }

        let additionalAmount = 0;
        const stockDeductions: { productId: string; quantity: number; type?: string; }[] = [];

        for (const itemDto of dto.items) {
            let name = itemDto.name;
            let price = itemDto.price;

            // If productId is provided, fetch product details
            if (itemDto.productId) {
                const product = await this.productRepo.findOne({ where: { id: itemDto.productId } });
                if (!product) throw new NotFoundException(`Product ${itemDto.productId} not found`);

                name = name || product.name;
                price = price !== undefined ? price : Number(product.price);

                // Inherit type from product if not specified
                if (!itemDto.type && product.type) {
                    itemDto.type = product.type.toLowerCase();
                }

                // Stock Deduction Logic
                if (product.isStockItem) {
                    stockDeductions.push({
                        productId: product.id,
                        quantity: itemDto.quantity,
                        type: itemDto.type
                    });
                }
            }

            if (!name || price === undefined) {
                throw new Error('Item name and price are required if productId is not provided');
            }

            const total = itemDto.quantity * price;
            additionalAmount += total;

            const orderItem = this.orderItemRepo.create({
                productId: itemDto.productId,
                name,
                price,
                quantity: itemDto.quantity,
                total,
                type: itemDto.type || 'product',
                isCheckoutItem: !!dto.isCheckout
            });

            if (!order.items) order.items = [];
            order.items.push(orderItem);
        }

        order.totalAmount = (Number(order.totalAmount) || 0) + additionalAmount;

        const savedOrder = await this.orderRepo.save(order);

        // Execute stock deductions
        for (const deduction of stockDeductions) {
            let reason = StockMovementReason.SALE;
            if (deduction.type === 'damage') {
                reason = StockMovementReason.DAMAGED;
            }

            await this.stockMovementsService.createMovement(hotelId, {
                productId: deduction.productId,
                type: StockMovementType.OUT,
                reason: reason,
                quantity: deduction.quantity,
                referenceId: savedOrder.id,
                referenceType: 'ORDER',
                createdById: dto.createBy,
            });
        }

        return savedOrder;
    }

    async findUnpaidByRoom(roomId: string): Promise<Order[]> {
        return await this.orderRepo.find({
            where: {
                roomId,
                status: OrderStatus.PENDING
            },
            relations: ['items', 'items.product'],
            order: { createdAt: 'DESC' }
        });
    }

    async updateStatus(orderId: string, status: OrderStatus): Promise<Order> {
        const order = await this.orderRepo.findOne({ where: { id: orderId } });
        if (!order) throw new NotFoundException(`Order ${orderId} not found`);

        order.status = status;
        return await this.orderRepo.save(order);
    }

    async findByCheckinId(checkinId: string): Promise<Order[]> {
        return await this.orderRepo.find({
            where: { checkinId },
            relations: ['items', 'items.product'],
            order: { createdAt: 'DESC' }
        });
    }

    async cancelOrdersByCheckoutId(checkoutId: string): Promise<void> {
        // Deprecated: Logic moved to handleCheckoutCancellation
    }

    async handleCheckoutCancellation(checkinId: string, deleteItemIds: string[], cancelledById: string): Promise<void> {
        const orders = await this.orderRepo.find({
            where: { checkinId },
            relations: ['items', 'items.product']
        });

        for (const order of orders) {
            // Filter items to delete (must be checkout items)
            const itemsToDelete = order.items.filter(item =>
                item.isCheckoutItem && deleteItemIds.includes(item.id)
            );

            order.items = itemsToDelete;

            if (itemsToDelete.length > 0) {
                // Restore stock
                for (const item of itemsToDelete) {
                    if (item.product && item.product.isStockItem) {
                        let reason = StockMovementReason.RETURN;
                        if (item.type === 'damage') {
                            reason = StockMovementReason.CORRECTION;
                        }

                        await this.stockMovementsService.createMovement(order.hotelId, {
                            productId: item.product.id,
                            type: StockMovementType.IN,
                            reason: reason,
                            quantity: item.quantity,
                            referenceId: order.id,
                            referenceType: 'CHECKOUT_CANCEL',
                            notes: `Checkout cancelled for order ${order.id}`,
                            createdById: cancelledById,
                        });
                    }

                }

                // Remove items
                await this.orderItemRepo.softDelete(
                    itemsToDelete.map(item => item.id)
                );

                // Update order total
                const deletedAmount = itemsToDelete.reduce((sum, item) => sum + Number(item.total), 0);
                order.totalAmount = Number(order.totalAmount) - deletedAmount;

                // If no items left, delete the order entirely
                const remainingItems = await this.orderItemRepo.count({ where: { orderId: order.id } });
                if (remainingItems === 0) {
                    await this.orderRepo.softRemove(order);
                } else {
                    await this.orderRepo.save(order);
                }
            }
        }
    }

    async linkToCheckout(orderId: string, checkoutId: string): Promise<void> {
        // Deprecated: No longer linking order to checkoutId
    }

    async removeOrderItem(itemId: string, createdById: string): Promise<void> {
        const item = await this.orderItemRepo.findOne({
            where: { id: itemId },
            relations: ['order', 'product', 'order.room']
        });
        if (!item) throw new NotFoundException(`Order item ${itemId} not found`);

        const order = item.order;

        // Restore stock if applicable
        if (item.product && item.product.isStockItem) {
            let reason = StockMovementReason.CORRECTION;
            // If it was a damage item, removing it implies it wasn't damaged (or mistake), so we correct it back.
            // If it was a sale, removing it implies return/cancellation.
            if (item.type === 'damage') {
                reason = StockMovementReason.CORRECTION;
            } else {
                reason = StockMovementReason.RETURN;
            }

            const roomInfo = order.room ? ` (Room ${order.room.number})` : '';
            await this.stockMovementsService.createMovement(order.hotelId, {
                productId: item.product.id,
                type: StockMovementType.IN,
                reason: reason,
                quantity: item.quantity,
                referenceId: order.id,
                referenceType: 'ORDER_REMOVE_ITEM',
                notes: `Removed item '${item.name}' from Order${roomInfo}`,
                createdById: createdById,
            });
        }

        // Remove the item
        // await this.orderItemRepo.remove(item);
        await this.orderItemRepo.update(item.id, { ...item, deletedAt: new Date() });

        // Update order total
        order.totalAmount = Number(order.totalAmount) - Number(item.total);

        // If no items left, delete the order entirely
        const remainingItems = await this.orderItemRepo.count({ where: { orderId: order.id } });
        if (remainingItems === 0) {
            await this.orderRepo.softRemove(order);
        } else {
            await this.orderRepo.save(order);
        }
    }

    deleteOrderItem(hotelId: string, itemId: string, createdById: string): Promise<void> {
        return this.removeOrderItem(itemId, createdById);
    }
}
