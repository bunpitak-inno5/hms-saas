import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BillingsService } from '../billings/billings.service';
import { RoomInspectionsService } from '../room-inspections/room-inspections.service';
import { RoomsService } from '../rooms/rooms.service';
import { ExtraChargesService } from '../extra-charges/extra-charges.service';
import { OrdersService } from '../orders/orders.service';
import { Checkout } from './checkout.entity';
import { Checkin } from '../checkins/checkin.entity';
import { Reservation } from '../reservations/reservation.entity';
import { Hotel } from '../hotels/hotel.entity';
import { Room } from '../rooms/room.entity';
import { RoomType } from '../room-types/room-type.entity';
import { Guest } from '../guests/guest.entity';
import { OrderStatus } from '../orders/order.entity';
import { CreateCheckoutDto, CheckoutChargeDto, UpdateBillingInfoDto } from '../../../../packages/shared/src/dto/checkouts/checkout.dto';
import { TransactionsService } from '../transactions/transactions.service';
import { TransactionType, TransactionCategory, TransferStatus } from '../../../../packages/shared/src';
import { RoomTransfersService } from 'src/room-transfers/room-transfers.service';
import { getNightsBetweenInHotelTimezone } from '../common/utils/hotelTimeHelper';

@Injectable()
export class CheckoutsService {
    constructor(
        @InjectRepository(Checkout)
        private checkoutRepo: Repository<Checkout>,
        @InjectRepository(Checkin)
        private checkinRepo: Repository<Checkin>,
        @InjectRepository(Reservation)
        private reservationRepo: Repository<Reservation>,
        @InjectRepository(Hotel)
        private hotelRepo: Repository<Hotel>,
        @InjectRepository(Room)
        private roomRepo: Repository<Room>,
        @InjectRepository(RoomType)
        private roomTypeRepo: Repository<RoomType>,
        @InjectRepository(Guest)
        private guestRepo: Repository<Guest>,
        private billingsService: BillingsService,
        private roomInspectionsService: RoomInspectionsService,
        private roomsService: RoomsService,
        private extraChargesService: ExtraChargesService,
        private ordersService: OrdersService,
        private transactionsService: TransactionsService,
        private roomTransfersService: RoomTransfersService,
    ) { }

    async startCheckout(hotelId: string, dto: CreateCheckoutDto): Promise<Checkout> {
        // ดึงข้อมูล Checkin เพื่อหาค่ามัดจำ และ billingType
        let depositAmount = 0;
        let checkinId: string | undefined;
        let billingType: 'daily' | 'hourly' | 'temporary' = 'daily';
        let paidAmount = 0;
        let paymentMethod: string | undefined;



        const checkin = await this.checkinRepo.findOne({
            where: [
                { guestId: dto.guestId, roomId: dto.roomId }, // Prioritize matching both guest and room
                { guestId: dto.guestId } // Fallback to guest only (legacy behavior)
            ],
            relations: ['reservation', 'room', 'room.roomType', 'guest'],
            order: { createdAt: 'DESC' }
        });

        if (checkin) {
            checkinId = checkin.id;
            // ดึงเงินมัดจำจาก checkin (อาจมาจากการจองหรือ walk-in)
            depositAmount = Number(checkin.depositAmount) || 0;
            // ดึง billingType จาก checkin
            billingType = checkin.billingType || 'daily';

            // รวมยอดที่จ่ายแล้ว (ค่าห้อง + ค่าจอง)
            paidAmount = (Number(checkin.roomPrice) || 0) + (Number(checkin.reservationPrice) || 0);

            // ดึงวิธีการชำระเงินจาก checkin
            paymentMethod = checkin.paymentMethod;
        }

        // Use current server time as checkout date to ensure it reflects "Now"
        const actualCheckOutDate = new Date();

        // Recalculate Room Charge based on actual billing type and duration
        const calculatedRoomCharges = await this.calculateRoomCharge(
            hotelId,
            dto.roomId,
            billingType,
            new Date(dto.checkInDate),
            actualCheckOutDate,
            checkin?.checkoutTime
        );

        // คำนวณ charges พร้อม amount
        const charges: Array<{
            id: string;
            type: string;
            description: string;
            quantity: number;
            unitPrice: number;
            amount: number;
            productId?: string;
        }> = [];

        let night = 1;

        // Add calculated room charges (may include base + overstay as separate items)
        calculatedRoomCharges.forEach((charge, index) => {
            charges.push({
                id: index === 0 ? `charge-room` : `charge-overstay`,
                type: charge.type,
                description: charge.description,
                quantity: charge.quantity,
                unitPrice: charge.unitPrice,
                amount: charge.amount,
            });

            if (index === 0) {
                night = charge.quantity;
            }
        });

        if (checkin.numberOfGuests > checkin.room.roomType.guestPerRoom) {
            const extraGuests = checkin.numberOfGuests - checkin.room.roomType.guestPerRoom;
            let extraPrice = checkin.room.roomType.pricePerExtraGuest * extraGuests * night;

            charges.push({
                id: `charge-extra-guests`,
                type: 'extra-guest',
                description: `ค่าผู้เข้าพักเกิน 1 คน x ${night} คืน`,
                quantity: extraGuests,
                unitPrice: checkin.room.roomType.pricePerExtraGuest,
                amount: extraPrice,
            });
        }

        // Add other charges from DTO (excluding room)
        dto.charges.forEach((charge, index) => {
            if (charge.type !== 'room' && charge.type !== 'extra-guest') {
                charges.push({
                    id: `charge-${index}`,
                    type: charge.type,
                    description: charge.description,
                    quantity: charge.quantity,
                    unitPrice: charge.unitPrice,
                    amount: charge.quantity * charge.unitPrice,
                    productId: charge.productId,
                });
            }
        });

        // Note: Extra charges logic removed as per requirement

        // ดึง Unpaid Orders (ระบบใหม่)
        const unpaidOrders = await this.ordersService.findUnpaidByRoom(dto.roomId);
        // Sort orders by createdAt ASC (Oldest first)
        unpaidOrders.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

        unpaidOrders.forEach(order => {
            order.items.forEach(item => {
                // Use the price recorded in the order item (snapshot), not the current product price
                const unitPrice = Number(item.price);

                // Determine charge type based on order item type
                let chargeType = 'order';
                if (item.type === 'damage') {
                    chargeType = 'damage';
                } else if (item.type === 'minibar') {
                    chargeType = 'minibar';
                }

                charges.push({
                    id: `order-item-${item.id}`,
                    type: chargeType,
                    description: item.name || item.product?.name,
                    quantity: item.quantity,
                    unitPrice: unitPrice,
                    amount: item.quantity * unitPrice,
                    productId: item.productId, // Pass productId
                });
            });
        });

        // Filter out charges with 0 amount (except room charge which might be free)
        // This fixes the issue of "stray 0s" appearing in the bill
        const validCharges = charges.filter(c => c.type === 'room' || c.amount > 0);
        const totalAmount = validCharges.reduce((sum, charge) => sum + charge.amount, 0);

        const checkout = this.checkoutRepo.create({
            hotelId,
            roomId: dto.roomId,
            roomNumber: dto.roomNumber,
            guestName: dto.guestName,
            guestPhone: dto.guestPhone,
            checkinId,
            depositAmount,
            billingType,
            checkInDate: dto.checkInDate,
            checkOutDate: actualCheckOutDate,
            charges: validCharges,
            totalAmount,
            paidAmount,
            paymentMethod, // Set initial payment method from checkin
            status: 'active',
        });

        const savedCheckout = await this.checkoutRepo.save(checkout);

        // Attach checkin with guest info so it's available in the response
        if (checkin) {
            savedCheckout.checkin = checkin;
        }

        // No need to link orders to checkout anymore as we use checkinId and isCheckoutItem flag

        return savedCheckout;
    }

    async updateCharges(
        checkoutId: string,
        additionalCharges: CheckoutChargeDto[]
    ): Promise<Checkout> {
        const checkout = await this.checkoutRepo.findOne({ where: { id: checkoutId } });
        if (!checkout) throw new NotFoundException('Checkout session not found');

        // เพิ่ม charges ใหม่
        const newCharges = additionalCharges.map((charge, index) => ({
            id: `charge-${Date.now()}-${index}`, // Use timestamp to avoid collision on deletion
            type: charge.type,
            description: charge.description,
            quantity: charge.quantity,
            unitPrice: charge.unitPrice,
            amount: charge.quantity * charge.unitPrice,
            productId: charge.productId,
        }));

        checkout.charges.push(...newCharges);
        checkout.totalAmount = checkout.charges.reduce((sum, charge) => sum + charge.amount, 0);

        return await this.checkoutRepo.save(checkout);
    }

    async removeCharge(checkoutId: string, chargeId: string, createdById: string): Promise<Checkout> {
        const checkout = await this.checkoutRepo.findOne({ where: { id: checkoutId } });
        if (!checkout) throw new NotFoundException('Checkout session not found');

        if (chargeId.startsWith('order-item-')) {
            const itemId = chargeId.replace('order-item-', '');
            try {
                await this.ordersService.removeOrderItem(itemId, createdById);
            } catch (error) {
                console.warn(`[CheckoutsService] Failed to remove order item ${itemId}:`, error.message);
                // Continue to remove from checkout charges even if order item not found (maybe already deleted)
            }
        }

        // Remove from checkout.charges
        const initialLength = checkout.charges.length;
        checkout.charges = checkout.charges.filter(c => c.id !== chargeId);

        if (checkout.charges.length !== initialLength) {
            checkout.totalAmount = checkout.charges.reduce((sum, charge) => sum + charge.amount, 0);
            await this.checkoutRepo.save(checkout);
        }

        return await this.findOne(checkoutId);
    }

    /**
     * บันทึก Inspection และ link กับ checkout session
     */
    async recordInspection(
        checkoutId: string,
        inspectionId: string
    ): Promise<Checkout> {
        const checkout = await this.checkoutRepo.findOne({ where: { id: checkoutId } });
        if (!checkout) throw new NotFoundException('Checkout session not found');

        checkout.inspectionId = inspectionId;
        return await this.checkoutRepo.save(checkout);
    }

    async processPayment(
        checkoutId: string,
        amount: number,
        method: 'cash' | 'card' | 'transfer',
        note?: string,
        receivedAmount?: number,
        changeAmount?: number
    ): Promise<Checkout> {
        const checkout = await this.checkoutRepo.findOne({ where: { id: checkoutId } });
        if (!checkout) throw new NotFoundException('Checkout session not found');

        // Convert decimal string to number before addition
        const currentPaid = Number(checkout.paidAmount) || 0;
        checkout.paidAmount = currentPaid + amount;

        checkout.paymentMethod = method;
        if (note) checkout.paymentNote = note;
        if (receivedAmount !== undefined) checkout['receivedAmount'] = receivedAmount;
        if (changeAmount !== undefined) checkout['changeAmount'] = changeAmount;

        return await this.checkoutRepo.save(checkout);
    }

    async updateDiscount(checkoutId: string, discount: number): Promise<Checkout> {
        const checkout = await this.checkoutRepo.findOne({ where: { id: checkoutId } });
        if (!checkout) throw new NotFoundException('Checkout session not found');

        checkout.discount = discount;
        return await this.checkoutRepo.save(checkout);
    }

    async completeCheckout(checkoutId: string, createdById?: string): Promise<any> {
        let checkout = await this.checkoutRepo.findOne({ where: { id: checkoutId } });
        if (!checkout) throw new NotFoundException('Checkout session not found');

        // Enrich with latest unpaid orders before processing
        checkout = await this.enrichWithUnpaidOrders(checkout);

        // Convert to number for proper comparison (decimal values from DB are strings)
        const paidAmount = Number(checkout.paidAmount);
        const totalAmount = Number(checkout.totalAmount);
        const depositAmount = Number(checkout.depositAmount) || 0;
        const discount = Number(checkout.discount) || 0;

        // คำนวณยอดที่ต้องชำระ (หักเงินมัดจำและส่วนลดออก)
        const amountDue = totalAmount - discount - depositAmount;

        // กรณีที่ต้องคืนเงิน (มัดจำมากกว่ายอดรวม) ไม่ต้องตรวจสอบ paidAmount
        if (amountDue > 0 && paidAmount < amountDue) {
            throw new BadRequestException(
                `ชำระเงินไม่ครบ: ชำระแล้ว ${paidAmount} บาท จากที่ต้องชำระ ${amountDue} บาท (รวม ${totalAmount} - ส่วนลด ${discount} - มัดจำ ${depositAmount})`
            );
        }

        // 1. สร้าง Billing + BillingDetails พร้อม inspectionId
        const billing = await this.billingsService.createBilling({
            hotelId: checkout.hotelId,
            roomId: checkout.roomId,
            roomNumber: checkout.roomNumber,
            guestName: checkout.guestName,
            guestPhone: checkout.guestPhone,
            checkInDate: checkout.checkInDate,
            checkOutDate: checkout.checkOutDate,
            charges: checkout.charges.map(c => ({
                type: c.type,
                description: c.description,
                quantity: c.quantity,
                unitPrice: c.unitPrice,
                productId: c.productId, // Pass productId to billing
            })),
            depositAmount: checkout.depositAmount,  // เพิ่มเงินมัดจำ
            discount: checkout.discount, // เพิ่มส่วนลด
            paidAmount: checkout.paidAmount,
            receivedAmount: checkout.receivedAmount,
            changeAmount: checkout.changeAmount,
            billingType: checkout.billingType,
            paymentMethod: checkout.paymentMethod,
            paymentNote: checkout.paymentNote,
            inspectionId: checkout.inspectionId,
            checkinId: checkout.checkinId,
        });

        // 1.5 Mark extra charges as billed
        try {
            await this.extraChargesService.markAsBilled(checkout.roomId, checkout.id);
        } catch (error) {
            console.warn('[CheckoutsService] Failed to mark extra charges:', error.message);
        }

        // 1.6 Mark orders as billed
        try {
            const unpaidOrders = await this.ordersService.findUnpaidByRoom(checkout.roomId);
            for (const order of unpaidOrders) {
                await this.ordersService.updateStatus(order.id, OrderStatus.PAID);
            }
        } catch (error) {
            console.warn('[CheckoutsService] Failed to mark orders as billed:', error.message);
        }

        // 2. อัพเดทสถานะห้อง (available + dirty)
        try {
            await this.roomsService.update(checkout.roomId, {
                status: 'available',
                cleanStatus: 'dirty',
            });
        } catch (error) {
            console.warn('[CheckoutsService] Failed to update room status:', error.message);
        }

        // 3. อัพเดทสถานะการจองเป็น checked_out (ถ้ามี)
        if (checkout.checkinId) {
            try {
                const checkin = await this.checkinRepo.findOne({
                    where: { id: checkout.checkinId },
                    relations: ['reservation']
                });

                if (checkin?.reservation) {
                    await this.reservationRepo.update(
                        { id: checkin.reservation.id },
                        { status: 'checked_out' }
                    );
                }
            } catch (error) {
                console.warn('[CheckoutsService] Failed to update reservation status:', error.message);
            }
        }

        // 4. อัพเดทสถานะ checkout
        checkout.status = 'completed';
        await this.checkoutRepo.save(checkout);

        // 5. Create Income Transaction
        try {
            const transactionItems = checkout.charges.map(charge => {
                let category = TransactionCategory.OTHER_INCOME;
                if (charge.type === 'room' || charge.type === 'extra-guest') {
                    category = TransactionCategory.ROOM_REVENUE;
                } else if (charge.type === 'minibar' || charge.type === 'order') {
                    category = TransactionCategory.PRODUCT_SALE;
                } else if (charge.type === 'damage') {
                    category = TransactionCategory.OTHER_INCOME;
                } else if (charge.type === 'service') {
                    category = TransactionCategory.SERVICE;
                }

                return {
                    productId: charge.productId,
                    name: charge.description,
                    quantity: charge.quantity,
                    unitPrice: charge.unitPrice,
                    category: category
                };
            });

            await this.transactionsService.createTransaction(checkout.hotelId, {
                type: TransactionType.INCOME,
                category: TransactionCategory.ROOM_REVENUE,
                amount: (checkout.totalAmount - discount),
                paymentMethod: checkout.paymentMethod,
                referenceId: checkout.id,
                referenceType: 'CHECKOUT',
                relatedRoomId: checkout.roomId,
                billingId: billing.id,
                notes: `Checkout for Room ${checkout.roomNumber} (Guest: ${checkout.guestName})`,
                createdAt: new Date(),
                createdById: createdById,
                transactionDate: checkout.checkOutDate,
                items: transactionItems
            }, true);

            // 6. Reject Transfer room if any
            const checkTransferRoom = await this.roomTransfersService.checkRoomTransferByCriteria({
                guestName: checkout.guestName,
                fromRoomId: checkout.roomId,
                status: TransferStatus.PENDING
            });

            if (checkTransferRoom) {
                await this.roomTransfersService.reject(checkTransferRoom.id, createdById);
            }

        } catch (error) {
            console.warn('[CheckoutsService] Failed to create transaction:', error.message);
        }

        return {
            checkout,
            billing,
        };
    }

    async findOne(checkoutId: string): Promise<Checkout> {
        const checkout = await this.checkoutRepo.findOne({
            where: { id: checkoutId },
            relations: ['inspection']
        });
        if (!checkout) throw new NotFoundException('Checkout session not found');
        return await this.enrichWithUnpaidOrders(checkout);
    }

    async findAll(
        hotelId: string,
        filters?: {
            date?: string;
            status?: string;
            limit?: number;
        }
    ): Promise<Checkout[]> {
        const whereClause: any = { hotelId };

        // Filter by status if provided
        if (filters?.status) {
            // Map 'paid' to 'completed' status
            if (filters.status === 'paid') {
                whereClause.status = 'completed';
            } else {
                whereClause.status = filters.status;
            }
        } else {
            // Default: only active sessions (backward compatible)
            whereClause.status = 'active';
        }

        const queryBuilder = this.checkoutRepo
            .createQueryBuilder('checkout')
            .leftJoinAndSelect('checkout.inspection', 'inspection')
            .leftJoinAndSelect('checkout.checkin', 'checkin')
            .leftJoinAndSelect('checkin.guest', 'guest')
            .where(whereClause);

        // Filter by date if provided (use createdAt - actual checkout action date)
        if (filters?.date) {
            queryBuilder.andWhere('DATE(checkout.createdAt) = :date', { date: filters.date });
        }

        // Apply limit if provided
        if (filters?.limit) {
            queryBuilder.take(filters.limit);
        }

        queryBuilder.orderBy('checkout.createdAt', 'DESC');

        const checkouts = await queryBuilder.getMany();

        // Enrich active checkouts with unpaid orders
        return await Promise.all(checkouts.map(checkout => this.enrichWithUnpaidOrders(checkout)));
    }

    async cancelCheckout(checkoutId: string, deleteItemIds: string[] = [], cancelledById: string): Promise<void> {
        const checkout = await this.checkoutRepo.findOne({ where: { id: checkoutId } });
        if (!checkout) throw new NotFoundException('Checkout session not found');

        checkout.status = 'cancelled';
        await this.checkoutRepo.save(checkout);

        // Handle orders created during this checkout (delete selected items)
        // if (checkout.checkinId) {
        if (deleteItemIds.length > 0) {
            await this.ordersService.handleCheckoutCancellation(checkout.checkinId, deleteItemIds, cancelledById);
        }
    }

    async getCheckoutOrders(checkoutId: string) {
        const checkout = await this.checkoutRepo.findOne({ where: { id: checkoutId } });
        if (!checkout || !checkout.checkinId) return [];

        const orders = await this.ordersService.findByCheckinId(checkout.checkinId);

        // Filter only items marked as checkout items
        return orders.map(order => ({
            ...order,
            items: order.items.filter(item => item.isCheckoutItem)
        })).filter(order => order.items.length > 0);
    }

    async updateCheckoutDate(checkoutId: string, checkOutDate: Date): Promise<Checkout> {
        const checkout = await this.checkoutRepo.findOne({ where: { id: checkoutId } });
        if (!checkout) throw new NotFoundException('Checkout session not found');

        // Only allow updating if status is active (not completed or cancelled)
        if (checkout.status !== 'active') {
            throw new BadRequestException('Cannot update checkout date for completed or cancelled checkout');
        }

        // Update checkout date
        checkout.checkOutDate = checkOutDate;

        // Fetch checkin for scheduled checkout time
        let scheduledCheckOutDate: Date | undefined;
        if (checkout.checkinId) {
            const checkin = await this.checkinRepo.findOne({ where: { id: checkout.checkinId } });
            scheduledCheckOutDate = checkin?.checkoutTime;
        }

        // Recalculate room charges based on new date
        const roomChargeIndex = checkout.charges.findIndex(c => c.type === 'room');
        if (roomChargeIndex !== -1 && checkout.billingType) {
            const calculatedRoomCharges = await this.calculateRoomCharge(
                checkout.hotelId,
                checkout.roomId,
                checkout.billingType,
                new Date(checkout.checkInDate),
                new Date(checkOutDate),
                scheduledCheckOutDate
            );

            // Remove old room and overstay charges
            const newCharges = checkout.charges.filter(c => c.type !== 'room');

            // Add new calculated charges (may include base + overstay as separate items)
            calculatedRoomCharges.forEach((charge, index) => {
                newCharges.push({
                    id: index === 0 ? `charge-room` : `charge-overstay`,
                    type: charge.type,
                    description: charge.description,
                    quantity: charge.quantity,
                    unitPrice: charge.unitPrice,
                    amount: charge.amount,
                });
            });

            checkout.charges = newCharges;
        }

        // Recalculate total amount
        checkout.totalAmount = checkout.charges.reduce((sum, charge) => sum + charge.amount, 0);

        await this.checkoutRepo.save(checkout);

        // Enrich with unpaid orders before returning so the frontend sees them
        return await this.enrichWithUnpaidOrders(checkout);
    }

    private async calculateRoomCharge(
        hotelId: string,
        roomId: string,
        billingType: 'daily' | 'hourly' | 'temporary',
        checkInDate: Date,
        checkOutDate: Date,
        scheduledCheckOutDate?: Date
    ): Promise<Array<{ type: string; description: string; quantity: number; unitPrice: number; amount: number; }>> {
        const room = await this.roomRepo.findOne({
            where: { id: roomId },
            relations: ['roomType']
        });

        if (!room || !room.roomType) {
            throw new NotFoundException('Room or Room Type not found');
        }

        const hotel = await this.hotelRepo.findOne({ where: { id: hotelId } });
        const roundingMinutes = hotel?.hourlyRoundingMinutes || 0;

        const charges: Array<{ type: string; description: string; quantity: number; unitPrice: number; amount: number; }> = [];

        const durationMs = checkOutDate.getTime() - checkInDate.getTime();
        const durationHours = durationMs / (1000 * 60 * 60);

        if (billingType === 'daily') {
            // Logic: Fixed Nights based on Schedule + Hourly Overstay (Separate Items)
            const hotelTimezone = hotel?.timezone || 'Asia/Bangkok';

            // 1. Calculate Base Charge (based on Scheduled Date or Actual if no schedule)
            const baseCheckOutDate = scheduledCheckOutDate || checkOutDate;

            const nights = getNightsBetweenInHotelTimezone(checkInDate, baseCheckOutDate, hotelTimezone);

            // Base Price
            let baseUnitPrice = 0;
            if (Number(room.roomType.promotionBasePrice) > 0) {
                baseUnitPrice = Number(room.roomType.promotionBasePrice);
            } else {
                baseUnitPrice = Number(room.roomType.basePrice);
            }

            const baseAmount = nights * baseUnitPrice;
            charges.push({
                type: 'room',
                description: `ค่าห้องพัก ${nights} คืน`,
                quantity: nights,
                unitPrice: baseUnitPrice,
                amount: baseAmount,
            });

            // 2. Calculate Overstay (Only if Actual > Scheduled) - Separate Item
            if (scheduledCheckOutDate && checkOutDate.getTime() > scheduledCheckOutDate.getTime()) {
                const overstayMs = checkOutDate.getTime() - scheduledCheckOutDate.getTime();
                const overstayHoursRaw = overstayMs / (1000 * 60 * 60);

                let overstayHours = Math.floor(overstayHoursRaw);
                const remainderMinutes = (overstayHoursRaw - overstayHours) * 60;

                if (roundingMinutes > 0) {
                    if (remainderMinutes > roundingMinutes) overstayHours += 1;
                } else {
                    if (remainderMinutes > 0) overstayHours += 1;
                }

                if (overstayHours > 0) {
                    // Get Hourly Price
                    let hourlyPrice = 0;
                    if (Number(room.roomType.promotionPricePerHour) > 0) {
                        hourlyPrice = Number(room.roomType.promotionPricePerHour);
                    } else {
                        hourlyPrice = Number(room.roomType.pricePerHour);
                    }

                    const overstayAmount = overstayHours * hourlyPrice;
                    charges.push({
                        type: 'room',
                        description: `ค่าพักเกิน ${overstayHours} ชม.`,
                        quantity: overstayHours,
                        unitPrice: hourlyPrice,
                        amount: overstayAmount,
                    });
                }
            }

        } else if (billingType === 'temporary') {
            const baseHours = 3;
            let basePrice = 0;
            let hourlyPrice = 0;

            // Check if promotion prices are available
            const hasPromotion = Number(room.roomType.promotionTemporaryPrice) > 0;

            if (hasPromotion) {
                basePrice = Number(room.roomType.promotionTemporaryPrice);
                hourlyPrice = Number(room.roomType.promotionPricePerHour) > 0 ? Number(room.roomType.promotionPricePerHour) : Number(room.roomType.pricePerHour);
            } else {
                basePrice = Number(room.roomType.temporaryPrice);
                hourlyPrice = Number(room.roomType.pricePerHour);
            }

            // Base temporary charge
            charges.push({
                type: 'room',
                description: `ค่าห้องพักชั่วคราว (3 ชม.)`,
                quantity: 1,
                unitPrice: basePrice,
                amount: basePrice,
            });

            // Calculate overstay if duration > base hours
            if (durationHours > baseHours) {
                const overstayHoursRaw = durationHours - baseHours;
                let overstayHours = Math.floor(overstayHoursRaw);
                const remainderMinutes = (overstayHoursRaw - overstayHours) * 60;

                if (roundingMinutes > 0) {
                    if (remainderMinutes > roundingMinutes) overstayHours += 1;
                } else {
                    if (remainderMinutes > 0) overstayHours += 1;
                }

                if (overstayHours > 0) {
                    const overstayAmount = overstayHours * hourlyPrice;
                    charges.push({
                        type: 'room',
                        description: `ค่าพักเกิน ${overstayHours} ชม.`,
                        quantity: overstayHours,
                        unitPrice: hourlyPrice,
                        amount: overstayAmount,
                    });
                }
            }

        } else if (billingType === 'hourly') {
            let hours = Math.floor(durationHours);
            const remainderMinutes = (durationHours - hours) * 60;

            if (roundingMinutes > 0) {
                if (remainderMinutes > roundingMinutes) {
                    hours += 1;
                }
            } else {
                if (remainderMinutes > 0) hours += 1;
            }

            const quantity = Math.max(1, hours);

            let unitPrice = 0;
            if (Number(room.roomType.promotionPricePerHour) > 0) {
                unitPrice = Number(room.roomType.promotionPricePerHour);
            } else {
                unitPrice = Number(room.roomType.pricePerHour);
            }

            charges.push({
                type: 'room',
                description: `ค่าห้องพัก ${quantity} ชั่วโมง`,
                quantity: quantity,
                unitPrice: unitPrice,
                amount: quantity * unitPrice,
            });
        }

        return charges;
    }

    private getCategoryLabel(category: string): string {
        const labels: Record<string, string> = {
            'other': 'อื่นๆ',
            'damage': 'ค่าเสียหาย',
            'minibar': 'มินิบาร์',
        };
        return labels[category] || category;
    }

    private async enrichWithUnpaidOrders(checkout: Checkout): Promise<Checkout> {
        // Only enrich active checkouts
        if (checkout.status !== 'active') return checkout;

        try {
            const unpaidOrders = await this.ordersService.findUnpaidByRoom(checkout.roomId);
            // Sort orders by createdAt ASC (Oldest first)
            unpaidOrders.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

            // Create a Set of existing order item IDs in charges to avoid duplicates
            // Format in charges: `order-item-${item.id}`
            const existingChargeIds = new Set(checkout.charges.map(c => c.id));

            let hasNewCharges = false;

            unpaidOrders.forEach(order => {
                order.items.forEach(item => {
                    const chargeId = `order-item-${item.id}`;
                    if (!existingChargeIds.has(chargeId)) {
                        // Use the price recorded in the order item (snapshot), not the current product price
                        const unitPrice = Number(item.price);

                        // Determine charge type based on order item type
                        let chargeType = 'order';
                        if (item.type === 'damage') {
                            chargeType = 'damage';
                        } else if (item.type === 'minibar') {
                            chargeType = 'minibar';
                        }

                        checkout.charges.push({
                            id: chargeId,
                            type: chargeType,
                            description: item.name || item.product?.name,
                            quantity: item.quantity,
                            unitPrice: unitPrice,
                            amount: item.quantity * unitPrice,
                            productId: item.productId,
                        });
                        hasNewCharges = true;
                    }
                });
            });

            if (hasNewCharges) {
                // Recalculate total amount
                checkout.totalAmount = checkout.charges.reduce((sum, charge) => sum + charge.amount, 0);
            }
        } catch (error) {
            console.warn(`[CheckoutsService] Failed to enrich checkout ${checkout.id} with unpaid orders:`, error.message);
        }

        return checkout;
    }

    async updateBillingInfo(
        checkoutId: string,
        dto: UpdateBillingInfoDto
    ): Promise<Checkout> {
        const checkout = await this.checkoutRepo.findOne({
            where: { id: checkoutId },
            relations: ['checkin', 'checkin.guest']
        });
        if (!checkout) throw new NotFoundException('Checkout session not found');

        // Update checkout-level info (if any)
        if (dto.guestName) checkout.guestName = dto.guestName;
        if (dto.guestPhone) checkout.guestPhone = dto.guestPhone;

        // Update related Guest info if checkin exists
        if (checkout.checkin && checkout.checkin.guest) {
            const guest = checkout.checkin.guest;
            if (dto.guestName) guest.name = dto.guestName;
            if (dto.guestPhone) guest.phone = dto.guestPhone;
            if (dto.guestCitizenId) guest.citizenId = dto.guestCitizenId;
            if (dto.companyName) guest.companyName = dto.companyName;
            if (dto.taxId) guest.taxId = dto.taxId;
            if (dto.address) guest.address = dto.address;
            if (dto.subDistrict !== undefined) guest.subDistrict = dto.subDistrict;
            if (dto.district !== undefined) guest.district = dto.district;
            if (dto.province !== undefined) guest.province = dto.province;
            if (dto.zipCode !== undefined) guest.zipCode = dto.zipCode;
            if (dto.isTaxInvoiceRequired !== undefined) guest.isTaxInvoiceRequired = dto.isTaxInvoiceRequired;

            await this.guestRepo.save(guest);
        }

        // Save checkout
        if (checkout.checkin) {
            await this.checkinRepo.save(checkout.checkin);
        }

        return await this.checkoutRepo.save(checkout);
    }
}
