import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { RoomTransfer, TransferStatus } from './room-transfer.entity';
import { RoomsService } from '../rooms/rooms.service';
import { HousekeepingService } from '../housekeeping/housekeeping.service';
import { CheckinsService } from '../checkins/checkins.service';
import { ReservationsService } from '../reservations/reservations.service';
import { RoomTransferPageOptionsDto, PageDto, PageMetaDto, RoomTransferCriteriaDto } from '../../../../packages/shared/src';
import { OrdersService } from 'src/orders/orders.service';

@Injectable()
export class RoomTransfersService {
    constructor(
        @InjectRepository(RoomTransfer)
        private roomTransfersRepository: Repository<RoomTransfer>,
        private roomsService: RoomsService,
        private housekeepingService: HousekeepingService,
        private checkinsService: CheckinsService,
        private reservationsService: ReservationsService,
        private ordersService: OrdersService, // Assume there's an OrdersService to handle order updates
    ) { }

    /**
     * สร้างคำขอย้ายห้อง
     */
    async create(createDto: any, userId: string): Promise<RoomTransfer> {
        const { fromRoomId, toRoomId, guestName, guestPhone, reason, createHousekeepingTask = true } = createDto;

        // ตรวจสอบว่าห้องต้นทางมีรายการย้ายที่ยังไม่เสร็จสิ้นอยู่หรือไม่
        const existingFromTransfer = await this.roomTransfersRepository.findOne({
            where: [
                { fromRoomId, status: TransferStatus.PENDING },
                { fromRoomId, status: TransferStatus.APPROVED },
            ],
        });

        if (existingFromTransfer) {
            throw new BadRequestException(
                `ห้อง ${fromRoomId} มีรายการย้ายห้องที่ยังไม่เสร็จสิ้นอยู่แล้ว กรุณาลบหรือดำเนินการรายการเดิมให้เสร็จสิ้นก่อน`
            );
        }

        // ตรวจสอบว่าห้องปลายทางมีรายการย้ายที่ยังไม่เสร็จสิ้นอยู่หรือไม่
        const existingToTransfer = await this.roomTransfersRepository.findOne({
            where: [
                { toRoomId, status: TransferStatus.PENDING },
                { toRoomId, status: TransferStatus.APPROVED },
            ],
        });

        if (existingToTransfer) {
            throw new BadRequestException(
                `ห้อง ${toRoomId} กำลังถูกจองเป็นห้องปลายทางในรายการย้ายห้องที่ยังไม่เสร็จสิ้น กรุณาเลือกห้องอื่น`
            );
        }

        // ตรวจสอบห้องต้นทาง
        const fromRoom = await this.roomsService.findOne(fromRoomId);
        if (!fromRoom) {
            throw new NotFoundException(`ไม่พบห้อง ${fromRoomId}`);
        }

        // ห้องต้นทางต้องเป็น OCCUPIED หรือ RESERVED เท่านั้น
        if (fromRoom.status !== 'occupied' && fromRoom.status !== 'reserved') {
            throw new BadRequestException('สามารถย้ายได้เฉพาะห้องที่มีแขกหรือห้องที่จองแล้ว');
        }

        // ตรวจสอบห้องปลายทาง
        const toRoom = await this.roomsService.findOne(toRoomId);
        if (!toRoom) {
            throw new NotFoundException(`ไม่พบห้อง ${toRoomId}`);
        }

        // ห้องปลายทางต้องว่างและสะอาด
        if (toRoom.status !== 'available') {
            throw new BadRequestException('ห้องปลายทางต้องว่าง');
        }

        if (toRoom.cleanStatus !== 'clean') {
            throw new BadRequestException('ห้องปลายทางต้องสะอาดแล้ว');
        }

        // ห้ามย้ายห้องเดียวกัน
        if (fromRoomId === toRoomId) {
            throw new BadRequestException('ไม่สามารถย้ายไปห้องเดิมได้');
        }

        const transfer = await this.roomTransfersRepository.create({
            fromRoomId,
            toRoomId,
            guestName,
            guestPhone,
            reason,
            createHousekeepingTask,
            status: TransferStatus.PENDING,
            requestedByUserId: userId,
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        return this.roomTransfersRepository.save(transfer);
    }

    /**
     * อนุมัติคำขอย้ายห้อง
     */
    async approve(id: string, userId: string): Promise<RoomTransfer> {
        const transfer = await this.findOne(id);

        if (transfer.status !== TransferStatus.PENDING) {
            throw new BadRequestException('สามารถอนุมัติได้เฉพาะคำขอที่รออนุมัติเท่านั้น');
        }

        // อัปเดตสถานะห้อง
        const fromRoom = transfer.fromRoom;
        const toRoom = transfer.toRoom;

        // ย้ายสถานะห้อง
        if (fromRoom.status === 'occupied') {
            await this.roomsService.update(toRoom.id, { status: 'occupied' });

            // ถ้าเลือกให้ทำความสะอาดห้องเก่า -> ห้องกลายเป็น dirty
            // ถ้าไม่เลือก -> ห้องกลายเป็น available และ clean ทันที
            if (transfer.createHousekeepingTask) {
                await this.roomsService.update(fromRoom.id, { status: 'available', cleanStatus: 'dirty' });
            } else {
                await this.roomsService.update(fromRoom.id, { status: 'available', cleanStatus: 'clean' });
            }
        } else if (fromRoom.status === 'reserved') {
            await this.roomsService.update(toRoom.id, { status: 'reserved' });
            await this.roomsService.update(fromRoom.id, { status: 'available', cleanStatus: 'clean' });

            // อัปเดตการจอง (สำหรับห้องที่ยังไม่เช็คอิน)
            try {
                const reservations = await this.reservationsService.findByRoom(fromRoom.id);
                // หาการจองที่ยังไม่เช็คอินและยังไม่ยกเลิก (pending, confirmed)
                const activeReservations = reservations.filter(r =>
                    r.status === 'pending' || r.status === 'confirmed'
                );

                // เรียงตามวันที่เข้าพัก (เอาอันที่ใกล้ที่สุด)
                const sortedReservations = activeReservations.sort((a, b) =>
                    new Date(a.arrivalDate).getTime() - new Date(b.arrivalDate).getTime()
                );

                if (sortedReservations.length > 0) {
                    const currentReservation = sortedReservations[0];
                    await this.reservationsService.update(currentReservation.id, {
                        roomId: toRoom.id
                    });
                }
            } catch (error) {
                console.error('Failed to update reservation:', error);
            }
        }

        // สร้างงานแม่บ้านสำหรับห้องเก่า (ถ้าเลือกไว้และเป็น occupied)
        if (transfer.createHousekeepingTask) {
            try {
                // Check for existing active housekeeping tasks
                const existingTasks = await this.housekeepingService.findByRoom(fromRoom.id);
                const activeTask = existingTasks.find(t => t.status === 'pending' || t.status === 'in_progress');

                if (activeTask) {
                    // If there is an active task, update it instead of creating a new one
                    await this.housekeepingService.updateHousekeeping(activeTask.id, {
                        notes: activeTask.notes ? `${activeTask.notes}\n(ย้ายห้องไป ${toRoom.number})` : `(ย้ายห้องไป ${toRoom.number})`,
                        source: 'transfer',
                        previousRoomStatus: 'occupied' // Ensure previous status is set correctly for restoration
                    });
                } else {
                    await this.housekeepingService.createHousekeeping({
                        roomId: fromRoom.id,
                        task: 'cleaning',
                        notes: `งานทำความสะอาดหลังย้ายห้อง (จากห้อง ${fromRoom.number} ไปห้อง ${toRoom.number})`,
                        assignedToUserId: null, // ยังไม่กำหนดผู้รับผิดชอบ
                        source: 'transfer', // Mark as transfer source
                        previousRoomStatus: 'occupied', // Save previous status for restoration
                    });
                }
            } catch (error) {
                console.error('Failed to create/update housekeeping task:', error);
                // ไม่ throw error เพื่อไม่ให้การย้ายห้องล้มเหลว
            }
        }

        // อัปเดตการเช็คอิน - ย้าย guest ไปห้องใหม่
        if (fromRoom.status === 'occupied') {
            try {
                // หา active checkin ของห้องเก่า (ห้อง occupied แสดงว่ามี guest อยู่)
                const activeCheckins = await this.checkinsService.findByRoom(fromRoom.id);

                // เอา checkin ล่าสุด (เรียงตาม checkinTime จากมากไปน้อย)
                const sortedCheckins = activeCheckins.sort((a, b) =>
                    new Date(b.checkinTime).getTime() - new Date(a.checkinTime).getTime()
                );

                if (sortedCheckins.length > 0) {
                    const currentCheckin = sortedCheckins[0];
                    // อัปเดต checkin ให้ชี้ไปห้องใหม่
                    await this.checkinsService.update(currentCheckin.id, {
                        roomId: toRoom.id,
                    });

                    // อัปเดต reservation ที่ผูกกับ checkin นี้ด้วย (ถ้ามี)
                    if (currentCheckin.reservationId) {
                        await this.reservationsService.update(currentCheckin.reservationId, {
                            roomId: toRoom.id
                        });
                    }


                    // ถ้ามีการสั่ง order จากห้องเก่า ให้ย้ายไปห้องใหม่ด้วย
                    try {
                        const ordersFromOldRoom = await this.ordersService.findByCheckinId(currentCheckin.id);

                        // กรอง order ที่ยังไม่จ่ายและมี items
                        const unpaidOrders = ordersFromOldRoom?.filter(
                            order => order.status !== 'PAID' && order.items?.length > 0
                        ) || [];

                        // อัปเดตทุก order ที่ยังไม่จ่าย
                        if (unpaidOrders.length > 0) {
                            await Promise.all(
                                unpaidOrders.map(order =>
                                    this.ordersService.update(order.id, { roomId: toRoom.id })
                                )
                            );
                        }
                    } catch (error) {
                        console.error('Failed to update orders:', error);
                        // ไม่ throw error เพื่อไม่ให้การย้ายห้องล้มเหลว
                    }
                }
            } catch (error) {
                console.error('Failed to update checkin:', error);
                // ไม่ throw error เพื่อไม่ให้การย้ายห้องล้มเหลว
            }
        }

        transfer.status = TransferStatus.COMPLETED;
        transfer.approvedByUserId = userId;
        transfer.completedAt = new Date();

        return this.roomTransfersRepository.save(transfer);
    }

    /**
     * ปฏิเสธคำขอย้ายห้อง
     */
    async reject(id: string, userId: string): Promise<RoomTransfer> {
        const transfer = await this.findOne(id);

        if (transfer.status !== TransferStatus.PENDING) {
            throw new BadRequestException('สามารถปฏิเสธได้เฉพาะคำขอที่รออนุมัติเท่านั้น');
        }

        transfer.status = TransferStatus.REJECTED;
        transfer.approvedByUserId = userId;

        return this.roomTransfersRepository.save(transfer);
    }

    /**
     * ดึงสถิติการย้ายห้อง
     */
    async getStats(startDate?: string, endDate?: string) {
        const whereDate: { createdAt?: any; } = {};

        const hasStart = typeof startDate === 'string' && startDate.trim().length > 0;
        const hasEnd = typeof endDate === 'string' && endDate.trim().length > 0;

        if (hasStart && hasEnd) {
            const start = new Date(startDate!);
            const end = new Date(endDate!);
            // Ensure end includes the whole day (mirrors list behavior)
            end.setHours(23, 59, 59, 999);
            whereDate.createdAt = Between(start, end);
        } else if (hasStart) {
            whereDate.createdAt = MoreThanOrEqual(new Date(startDate!));
        } else if (hasEnd) {
            const end = new Date(endDate!);
            end.setHours(23, 59, 59, 999);
            whereDate.createdAt = LessThanOrEqual(end);
        }

        const pending = await this.roomTransfersRepository.count({ where: { status: TransferStatus.PENDING, ...whereDate } });
        const completed = await this.roomTransfersRepository.count({ where: { status: TransferStatus.COMPLETED, ...whereDate } });
        const rejected = await this.roomTransfersRepository.count({ where: { status: TransferStatus.REJECTED, ...whereDate } });
        return { pending, completed, rejected };
    }

    /**
     * ดึงรายการย้ายห้องทั้งหมด (รองรับการกรอง)
     */
    async findAll(pageOptionsDto: RoomTransferPageOptionsDto): Promise<PageDto<RoomTransfer>> {
        const queryBuilder = this.roomTransfersRepository
            .createQueryBuilder('transfer')
            .leftJoinAndSelect('transfer.fromRoom', 'fromRoom')
            .leftJoinAndSelect('fromRoom.roomType', 'fromRoomType')
            .leftJoinAndSelect('transfer.toRoom', 'toRoom')
            .leftJoinAndSelect('toRoom.roomType', 'toRoomType')
            .leftJoinAndSelect('transfer.requestedBy', 'requestedBy')
            .leftJoinAndSelect('transfer.approvedBy', 'approvedBy');

        // Apply search filter
        if (pageOptionsDto.search) {
            queryBuilder.andWhere(
                '(LOWER(transfer.guest_name) LIKE LOWER(:search) OR ' +
                'LOWER(transfer.guest_phone) LIKE LOWER(:search) OR ' +
                'CAST(fromRoom.number AS TEXT) LIKE :search OR ' +
                'CAST(toRoom.number AS TEXT) LIKE :search)',
                { search: `%${pageOptionsDto.search}%` }
            );
        }

        // Apply status filter
        if (pageOptionsDto.status && pageOptionsDto.status !== 'all') {
            queryBuilder.andWhere('transfer.status = :status', { status: pageOptionsDto.status });
        }

        // Apply date range filter
        if (pageOptionsDto.startDate) {
            queryBuilder.andWhere(
                "DATE((transfer.created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') >= :startDate",
                { startDate: pageOptionsDto.startDate }
            );
        }

        if (pageOptionsDto.endDate) {
            queryBuilder.andWhere(
                "DATE((transfer.created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') <= :endDate",
                { endDate: pageOptionsDto.endDate }
            );
        }

        queryBuilder
            .orderBy(`transfer.${pageOptionsDto.orderBy || 'createdAt'}`, pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }

    /**
     * ดึงรายการย้ายห้องตาม ID
     */
    async findOne(id: string): Promise<RoomTransfer> {
        const transfer = await this.roomTransfersRepository
            .createQueryBuilder('transfer')
            .leftJoinAndSelect('transfer.fromRoom', 'fromRoom')
            .leftJoinAndSelect('fromRoom.roomType', 'fromRoomType')
            .leftJoinAndSelect('transfer.toRoom', 'toRoom')
            .leftJoinAndSelect('toRoom.roomType', 'toRoomType')
            .leftJoinAndSelect('transfer.requestedBy', 'requestedBy')
            .leftJoinAndSelect('transfer.approvedBy', 'approvedBy')
            .where('transfer.id = :id', { id })
            .getOne();

        if (!transfer) {
            throw new NotFoundException(`ไม่พบรายการย้ายห้อง ID: ${id}`);
        }

        return transfer;
    }

    /**
     * อัปเดตรายการย้ายห้อง
     */
    async update(id: string, updateDto: any): Promise<RoomTransfer> {
        const transfer = await this.findOne(id);

        Object.assign(transfer, updateDto);

        return this.roomTransfersRepository.save(transfer);
    }

    /**
     * ลบรายการย้ายห้อง
     */
    async remove(id: string): Promise<void> {
        const transfer = await this.findOne(id);

        if (transfer.status === TransferStatus.COMPLETED) {
            throw new BadRequestException('ไม่สามารถลบรายการที่เสร็จสิ้นแล้ว');
        }

        await this.roomTransfersRepository.remove(transfer);
    }

    async checkRoomTransferByCriteria(criteria: RoomTransferCriteriaDto): Promise<RoomTransfer | null> {
        const queryBuilder = this.roomTransfersRepository.createQueryBuilder('transfer');

        if (criteria.fromRoomId) {
            queryBuilder.andWhere('transfer.fromRoomId = :fromRoomId', { fromRoomId: criteria.fromRoomId });
        }

        if (criteria.toRoomId) {
            queryBuilder.andWhere('transfer.toRoomId = :toRoomId', { toRoomId: criteria.toRoomId });
        }

        if (criteria.status) {
            queryBuilder.andWhere('transfer.status = :status', { status: criteria.status });
        }

        if (criteria.guestName) {
            queryBuilder.andWhere('LOWER(transfer.guestName) = LOWER(:guestName)', { guestName: criteria.guestName });
        }

        const transfer = await queryBuilder.getOne();
        return transfer || null;
    }
}
