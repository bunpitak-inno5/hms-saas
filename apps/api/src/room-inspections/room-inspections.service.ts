import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { RoomInspection } from './room-inspection.entity';
import { CreateRoomInspectionDto, CompleteRoomInspectionDto, DamageItemDto, MinibarItemDto } from '../../../../packages/shared/src/dto/room-inspections/room-inspection.dto';
import { OrdersService } from '../orders/orders.service';
import { Checkout } from '../checkouts/checkout.entity';
import { DamageItemsMasterService } from '../damage-items-master/damage-items-master.service';

@Injectable()
export class RoomInspectionsService extends BaseService<RoomInspection> {
    constructor(
        @InjectRepository(RoomInspection)
        private readonly roomInspectionRepository: Repository<RoomInspection>,
        @InjectRepository(Checkout)
        private readonly checkoutRepository: Repository<Checkout>,
        private readonly ordersService: OrdersService,
        private readonly damageItemsMasterService: DamageItemsMasterService,
    ) {
        super(roomInspectionRepository);
    }

    async findByRoom(roomId: string): Promise<RoomInspection[]> {
        return await this.roomInspectionRepository.find({
            where: { roomId },
            relations: ['room', 'inspectedByUser'],
            order: { inspectionTime: 'DESC' }
        });
    }

    async findByStatus(status: string): Promise<RoomInspection[]> {
        return await this.roomInspectionRepository.find({
            where: { status },
            relations: ['room', 'inspectedByUser'],
            order: { inspectionTime: 'DESC' }
        });
    }

    async findByInspector(inspectedByUserId: string): Promise<RoomInspection[]> {
        return await this.roomInspectionRepository.find({
            where: { inspectedByUserId },
            relations: ['room', 'inspectedByUser'],
            order: { inspectionTime: 'DESC' }
        });
    }

    async createInspection(hotelId: string, roomId: string): Promise<RoomInspection> {
        const inspection = this.roomInspectionRepository.create({
            hotelId,
            roomId,
            status: 'pending',
            damageItems: [],
            minibarItems: [],
        });
        return await this.roomInspectionRepository.save(inspection);
    }

    async completeInspection(
        id: string,
        inspectedByUserId: string,
        data: {
            status: 'passed' | 'failed';
            damageItems: DamageItemDto[];
            minibarItems: MinibarItemDto[];
            notes?: string;
        }
    ): Promise<RoomInspection> {
        try {
            await this.roomInspectionRepository.update(id, {
                inspectedByUserId,
                status: data.status,
                damageItems: data.damageItems,
                minibarItems: data.minibarItems,
                notes: data.notes,
            });

            // Create Order from inspection results
            const inspection = await this.findOne(id);
            const orderItems = [];

            if (data.minibarItems?.length > 0) {
                orderItems.push(...data.minibarItems.map(item => ({
                    productId: item.productId,
                    name: item.productName,
                    quantity: item.quantity,
                    price: item.unitPrice
                })));
            }

            if (data.damageItems?.length > 0) {
                for (const item of data.damageItems) {
                    let productId = undefined;
                    // Try to find the master item to get linked product
                    if (item.itemId) {
                        try {
                            const masterItem = await this.damageItemsMasterService.findOne(item.itemId);
                            if (masterItem && masterItem.productId) {
                                productId = masterItem.productId;
                            }
                        } catch (e) {
                            // Ignore error if item not found
                        }
                    }

                    orderItems.push({
                        name: `ค่าเสียหาย: ${item.itemName}`,
                        quantity: item.quantity,
                        price: item.repairCost,
                        type: 'damage',
                        productId: productId
                    });
                }
            }

            if (orderItems.length > 0) {
                // Find checkout linked to this inspection
                const checkout = await this.checkoutRepository.findOne({ where: { inspectionId: id } });

                await this.ordersService.createOrder(inspection.hotelId, {
                    roomId: inspection.roomId,
                    checkinId: checkout?.checkinId,
                    isCheckout: !!checkout,
                    items: orderItems,
                    createBy: inspectedByUserId,
                });
            }

            return inspection;
        } catch (error) {
            throw error;
        }
    }
}