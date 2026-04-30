import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Not, In, Brackets } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { Reservation } from './reservation.entity';
import { Room } from '../rooms/room.entity';
import { Checkin } from '../checkins/checkin.entity';
import { Checkout } from '../checkouts/checkout.entity';
import { Hotel } from '../hotels/hotel.entity';
import { CreateReservationDto, UpdateReservationDto } from '../../../../packages/shared/src/dto/reservations/reservation.dto';
import { ReservationPageOptionsDto } from '../../../../packages/shared/src/dto/reservations/reservation-page-options.dto';
import { PageDto } from '../../../../packages/shared/src/dto/common/page.dto';
import { PageMetaDto } from '../../../../packages/shared/src/dto/common/page-meta.dto';
import { applyHotelCheckinTime, applyHotelCheckoutTime } from '../common/utils/hotelTimeHelper';

@Injectable()
export class ReservationsService extends BaseService<Reservation> {
    constructor(
        @InjectRepository(Reservation)
        private readonly reservationRepository: Repository<Reservation>,
        @InjectRepository(Room)
        private readonly roomRepository: Repository<Room>,
        @InjectRepository(Checkin)
        private readonly checkinRepository: Repository<Checkin>,
        @InjectRepository(Checkout)
        private readonly checkoutRepository: Repository<Checkout>,
        @InjectRepository(Hotel)
        private readonly hotelRepository: Repository<Hotel>,
    ) {
        super(reservationRepository);
    }

    async findAllReservations(pageOptionsDto: ReservationPageOptionsDto): Promise<PageDto<Reservation>> {
        const queryBuilder = this.reservationRepository.createQueryBuilder('reservation');

        queryBuilder
            .leftJoinAndSelect('reservation.guest', 'guest')
            .leftJoinAndSelect('reservation.room', 'room')
            .leftJoinAndSelect('room.roomType', 'roomType');

        if (pageOptionsDto.search) {
            queryBuilder.andWhere(
                new Brackets((qb) => {
                    qb.where('guest.name ILIKE :search', { search: `%${pageOptionsDto.search}%` })
                        .orWhere('guest.phone ILIKE :search', { search: `%${pageOptionsDto.search}%` })
                        .orWhere('room.number ILIKE :search', { search: `%${pageOptionsDto.search}%` })
                        .orWhere('reservation.bookingNumber ILIKE :search', { search: `%${pageOptionsDto.search}%` });
                }),
            );
        }

        if (pageOptionsDto.status && pageOptionsDto.status !== 'all') {
            queryBuilder.andWhere('reservation.status = :status', { status: pageOptionsDto.status });
        }

        if (pageOptionsDto.startDate) {
            queryBuilder.andWhere(
                "DATE((reservation.arrivalDate AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') >= :startDate",
                { startDate: pageOptionsDto.startDate }
            );
        }

        if (pageOptionsDto.endDate) {
            queryBuilder.andWhere(
                "DATE((reservation.arrivalDate AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') <= :endDate",
                { endDate: pageOptionsDto.endDate }
            );
        }

        queryBuilder
            .orderBy('reservation.createdAt', pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }

    async getStats(startDate?: string, endDate?: string): Promise<{ pending: number; confirmed: number; checkedIn: number; checkedOut: number; cancelled: number; noShow: number; }> {
        const queryBuilder = this.reservationRepository
            .createQueryBuilder('reservation')
            .select('reservation.status', 'status')
            .addSelect('COUNT(reservation.id)', 'count');

        // Filter by date range if provided
        if (startDate) {
            queryBuilder.andWhere(
                "DATE((reservation.arrivalDate AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') >= :startDate",
                { startDate }
            );
        }
        if (endDate) {
            queryBuilder.andWhere(
                "DATE((reservation.arrivalDate AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') <= :endDate",
                { endDate }
            );
        }

        const stats = await queryBuilder
            .groupBy('reservation.status')
            .getRawMany();

        const result = {
            pending: 0,
            confirmed: 0,
            checkedIn: 0,
            checkedOut: 0,
            cancelled: 0,
            noShow: 0,
        };

        stats.forEach(stat => {
            switch (stat.status) {
                case 'pending':
                    result.pending = parseInt(stat.count);
                    break;
                case 'confirmed':
                    result.confirmed = parseInt(stat.count);
                    break;
                case 'checked_in':
                    result.checkedIn = parseInt(stat.count);
                    break;
                case 'checked_out':
                    result.checkedOut = parseInt(stat.count);
                    break;
                case 'cancelled':
                    result.cancelled = parseInt(stat.count);
                    break;
                case 'no_show':
                    result.noShow = parseInt(stat.count);
                    break;
            }
        });

        return result;
    }

    /**
     * Generate unique booking number in format: RES-YYYYMMDD-XXXX
     */
    private async generateBookingNumber(): Promise<string> {
        const today = new Date();
        const dateStr = today.toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD

        // Find the last booking number for today
        const lastBooking = await this.reservationRepository
            .createQueryBuilder('reservation')
            .where('reservation.bookingNumber LIKE :pattern', { pattern: `RES-${dateStr}-%` })
            .orderBy('reservation.bookingNumber', 'DESC')
            .getOne();

        let sequence = 1;
        if (lastBooking) {
            // Extract sequence number from last booking (RES-YYYYMMDD-XXXX)
            const lastSequence = parseInt(lastBooking.bookingNumber.split('-')[2]);
            sequence = lastSequence + 1;
        }

        // Format: RES-20251108-0001
        return `RES-${dateStr}-${sequence.toString().padStart(4, '0')}`;
    }

    async findByHotel(hotelId: string): Promise<Reservation[]> {
        return await this.reservationRepository.find({
            where: { hotelId },
            relations: ['hotel', 'guest', 'room']
        });
    }

    async findByStatus(status: string): Promise<Reservation[]> {
        return await this.reservationRepository.find({
            where: { status },
            relations: ['hotel', 'guest', 'room']
        });
    }

    async findByDateRange(startDate: Date, endDate: Date): Promise<Reservation[]> {
        return await this.reservationRepository.find({
            where: {
                arrivalDate: Between(startDate, endDate)
            },
            relations: ['hotel', 'guest', 'room']
        });
    }

    async findByRoom(roomId: string): Promise<Reservation[]> {
        return await this.reservationRepository.find({
            where: { roomId },
            relations: ['hotel', 'guest', 'room']
        });
    }

    async findByGuest(guestId: string): Promise<Reservation[]> {
        return await this.reservationRepository.find({
            where: { guestId },
            relations: ['hotel', 'guest', 'room']
        });
    }

    /**
     * Check if room is available for the given date range and time
     * @param roomId - Room ID to check
     * @param checkinTime - Check-in timestamp (with time)
     * @param checkoutTime - Check-out timestamp (with time)
     * @param excludeReservationId - Optional reservation ID to exclude (for edit mode)
     * @returns true if room is available, false otherwise
     * 
     * Logic:
     * - เช็คทับซ้อนกับ reservations (pending, confirmed, checked_in)
     * - เช็คทับซ้อนกับ checkins (ห้องที่มีแขกอยู่)
     * - Time overlap: checkinTime < existing.checkoutTime AND checkoutTime > existing.checkinTime
     */
    async isRoomAvailable(
        roomId: string,
        checkinTime: Date,
        checkoutTime: Date,
        excludeReservationId?: string
    ): Promise<boolean> {
        // Normalize to Date objects
        const normalizedCheckin = checkinTime instanceof Date ? checkinTime : new Date(checkinTime);
        const normalizedCheckout = checkoutTime instanceof Date ? checkoutTime : new Date(checkoutTime);

        // Check if times are valid
        if (normalizedCheckin >= normalizedCheckout) {
            return false;
        }

        // 1. Check overlapping reservations (pending, confirmed, checked_in)
        const reservationQuery = this.reservationRepository
            .createQueryBuilder('reservation')
            .where('reservation.roomId = :roomId', { roomId })
            .andWhere('reservation.status IN (:...activeStatuses)', {
                activeStatuses: ['pending', 'confirmed', 'checked_in']
            });

        // Exclude current reservation when editing
        if (excludeReservationId) {
            reservationQuery.andWhere('reservation.id != :excludeReservationId', { excludeReservationId });
        }

        const allReservations = await reservationQuery.getMany();

        // Filter overlapping in code (overlap > 1 second)
        const overlappingReservations = allReservations.filter(res => {
            const resCheckin = new Date(res.checkinTime).getTime();
            const resCheckout = new Date(res.checkoutTime).getTime();
            const newCheckin = normalizedCheckin.getTime();
            const newCheckout = normalizedCheckout.getTime();

            const overlapStart = Math.max(resCheckin, newCheckin);
            const overlapEnd = Math.min(resCheckout, newCheckout);
            const overlapMs = overlapEnd - overlapStart;

            return overlapMs > 1000;
        });


        // 2. Check overlapping check-ins (ห้องที่มีแขกเช็คอินอยู่แล้ว)
        // กรองเฉพาะ checkins ที่ยังไม่เช็คเอาต์ (ไม่มี completed checkout)
        const completedCheckouts = await this.checkoutRepository.find({
            where: { status: 'completed' },
            select: ['checkinId'],
        });
        const completedCheckinIds = completedCheckouts
            .map(co => co.checkinId)
            .filter(id => id != null && id !== undefined);

        const checkinQueryBuilder = this.checkinRepository
            .createQueryBuilder('checkin')
            .where('checkin.roomId = :roomId', { roomId });

        if (completedCheckinIds.length > 0) {
            checkinQueryBuilder.andWhere('checkin.id NOT IN (:...completedIds)', {
                completedIds: completedCheckinIds,
            });
        }

        const allCheckins = await checkinQueryBuilder.getMany();

        // Filter overlapping in code (overlap > 1 second)
        const overlappingCheckins = allCheckins.filter(chk => {
            const chkCheckin = new Date(chk.checkinTime).getTime();
            const chkCheckout = new Date(chk.checkoutTime).getTime();
            const newCheckin = normalizedCheckin.getTime();
            const newCheckout = normalizedCheckout.getTime();

            const overlapStart = Math.max(chkCheckin, newCheckin);
            const overlapEnd = Math.min(chkCheckout, newCheckout);
            const overlapMs = overlapEnd - overlapStart;

            return overlapMs > 1000;
        });

        const overlappingCheckinsCount = overlappingCheckins.length;


        // Room is available if there are no overlapping reservations AND no active check-ins
        return overlappingReservations.length === 0 && overlappingCheckinsCount === 0;
    }

    async createReservation(createReservationDto: CreateReservationDto): Promise<Reservation> {
        // Parse dates - if string format YYYY-MM-DD, parse as UTC midnight to avoid timezone issues
        const parseDate = (dateInput: Date | string): Date => {
            if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
                // Parse YYYY-MM-DD as UTC midnight (not local time)
                return new Date(dateInput + 'T00:00:00.000Z');
            }
            return new Date(dateInput);
        };

        const arrivalDate = parseDate(createReservationDto.arrivalDate);
        const departureDate = parseDate(createReservationDto.departureDate);
        const billingType = createReservationDto.billingType || 'daily';

        // Get hotel settings for default times
        const hotel = await this.hotelRepository.findOne({ where: {} });
        const hotelCheckinTime = hotel?.checkinTime || '14:00:00';
        const hotelCheckoutTime = hotel?.checkoutTime || '12:00:00';
        const hotelTimezone = hotel?.timezone || 'Asia/Bangkok';

        // Calculate checkinTime and checkoutTime based on billingType
        let checkinTime: Date;
        let checkoutTime: Date;

        if (billingType === 'daily') {
            // Daily: hotel's default check-in/out times
            checkinTime = new Date(arrivalDate);
            applyHotelCheckinTime(checkinTime, hotelCheckinTime, hotelTimezone);

            checkoutTime = new Date(departureDate);
            applyHotelCheckoutTime(checkoutTime, hotelCheckoutTime, hotelTimezone);
        } else {
            // Hourly: use provided checkinTime and checkoutTime or calculate from hours
            if (createReservationDto.checkinTime && createReservationDto.checkoutTime) {
                checkinTime = new Date(createReservationDto.checkinTime);
                checkoutTime = new Date(createReservationDto.checkoutTime);

            } else if (createReservationDto.hours) {
                checkinTime = new Date(arrivalDate);
                checkoutTime = new Date(checkinTime.getTime() + createReservationDto.hours * 60 * 60 * 1000);

            } else {
                throw new BadRequestException('สำหรับการจองชั่วคราว กรุณาระบุเวลาเช็คอิน-เช็คเอาท์ หรือจำนวนชั่วโมง');
            }
        }

        if (checkinTime >= checkoutTime) {
            console.error('❌ Validation failed:', {
                checkinTime: checkinTime.toISOString(),
                checkoutTime: checkoutTime.toISOString(),
                diff: checkoutTime.getTime() - checkinTime.getTime(),
            });
            throw new BadRequestException('เวลาเช็คเอาท์ต้องมาหลังเวลาเช็คอิน');
        }

        // Check if room exists
        const room = await this.roomRepository.findOne({
            where: { id: createReservationDto.roomId }
        });

        if (!room) {
            throw new NotFoundException('ไม่พบห้องที่ระบุ');
        }

        // Check if room is available for the selected time range
        const isAvailable = await this.isRoomAvailable(
            createReservationDto.roomId,
            checkinTime,
            checkoutTime
        );

        if (!isAvailable) {
            throw new BadRequestException('ห้องนี้ถูกจองหรือมีแขกอยู่ในช่วงเวลาที่เลือกแล้ว กรุณาเลือกห้องอื่นหรือเปลี่ยนเวลา');
        }

        // Generate unique booking number
        const bookingNumber = await this.generateBookingNumber();

        // Create reservation with calculated times
        return await this.create({
            ...createReservationDto,
            bookingNumber,
            billingType,
            checkinTime,
            checkoutTime,
        } as any);
    }

    async updateReservation(id: string, updateReservationDto: UpdateReservationDto): Promise<Reservation> {
        // Parse date helper (same as in createReservation)
        const parseDate = (dateInput: Date | string): Date => {
            if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
                // Parse YYYY-MM-DD as UTC midnight (not local time)
                return new Date(dateInput + 'T00:00:00.000Z');
            }
            return new Date(dateInput);
        };

        // Get current reservation
        const currentReservation = await this.findOne(id);

        if (!currentReservation) {
            throw new NotFoundException('ไม่พบการจองที่ระบุ');
        }

        // Only check availability if room or times are actually being changed
        const isChangingRoomOrTimes =
            updateReservationDto.roomId ||
            updateReservationDto.checkinTime ||
            updateReservationDto.checkoutTime ||
            updateReservationDto.arrivalDate ||
            updateReservationDto.departureDate ||
            updateReservationDto.billingType ||
            updateReservationDto.hours;

        if (isChangingRoomOrTimes) {
            const roomId = updateReservationDto.roomId || currentReservation.roomId;
            const billingType = updateReservationDto.billingType || currentReservation.billingType;

            // Calculate new checkinTime and checkoutTime
            let checkinTime: Date;
            let checkoutTime: Date;

            if (updateReservationDto.checkinTime && updateReservationDto.checkoutTime) {
                // Use provided times
                checkinTime = new Date(updateReservationDto.checkinTime);
                checkoutTime = new Date(updateReservationDto.checkoutTime);
            } else if (billingType === 'daily') {
                // Recalculate for daily
                const arrivalDate = updateReservationDto.arrivalDate
                    ? parseDate(updateReservationDto.arrivalDate)
                    : new Date(currentReservation.arrivalDate);
                const departureDate = updateReservationDto.departureDate
                    ? parseDate(updateReservationDto.departureDate)
                    : new Date(currentReservation.departureDate);

                // Get hotel settings for default times
                const hotel = await this.hotelRepository.findOne({ where: {} });
                const hotelCheckinTime = hotel?.checkinTime || '14:00:00';
                const hotelCheckoutTime = hotel?.checkoutTime || '12:00:00';
                const hotelTimezone = hotel?.timezone || 'Asia/Bangkok';

                checkinTime = new Date(arrivalDate);
                applyHotelCheckinTime(checkinTime, hotelCheckinTime, hotelTimezone);

                checkoutTime = new Date(departureDate);
                applyHotelCheckoutTime(checkoutTime, hotelCheckoutTime, hotelTimezone);
            } else {
                // Keep current times if not explicitly changed
                checkinTime = new Date(currentReservation.checkinTime);
                checkoutTime = new Date(currentReservation.checkoutTime);
            }

            // Validate times
            if (checkinTime >= checkoutTime) {
                throw new BadRequestException('เวลาเช็คเอาท์ต้องมาหลังเวลาเช็คอิน');
            }

            // If room is changed, check if new room exists
            if (updateReservationDto.roomId && updateReservationDto.roomId !== currentReservation.roomId) {
                const room = await this.roomRepository.findOne({
                    where: { id: updateReservationDto.roomId }
                });

                if (!room) {
                    throw new NotFoundException('ไม่พบห้องที่ระบุ');
                }
            }

            // Check if room is available (excluding current reservation)
            const isAvailable = await this.isRoomAvailable(
                roomId,
                checkinTime,
                checkoutTime,
                id // Exclude current reservation
            );

            if (!isAvailable) {
                throw new BadRequestException('ห้องนี้ถูกจองหรือมีแขกอยู่ในช่วงเวลาที่เลือกแล้ว กรุณาเลือกห้องอื่นหรือเปลี่ยนเวลา');
            }

            // Include calculated times in update
            return await this.update(id, {
                ...updateReservationDto,
                checkinTime,
                checkoutTime,
            });
        }

        return await this.update(id, updateReservationDto);
    }

    /**
     * Get available rooms for a specific time range
     * A room is available if there are no overlapping reservations or check-ins
     * 
     * @param checkinTime - Check-in timestamp
     * @param checkoutTime - Check-out timestamp
     * @param hotelId - Optional hotel filter
     * @param excludeReservationId - Optional reservation ID to exclude (for edit mode)
     */
    async getAvailableRooms(
        checkinTime: Date,
        checkoutTime: Date,
        hotelId?: string,
        excludeReservationId?: string
    ): Promise<Room[]> {


        // Build query to find all rooms
        const roomQuery = this.roomRepository.createQueryBuilder('room')
            .leftJoinAndSelect('room.roomType', 'roomType');

        if (hotelId) {
            roomQuery.where('room.hotelId = :hotelId', { hotelId });
        }

        const allRooms = await roomQuery.getMany();

        // Find all reservations that overlap with the requested time range
        const reservationQuery = this.reservationRepository
            .createQueryBuilder('reservation')
            .where('reservation.checkinTime < :checkoutTime', { checkoutTime })
            .andWhere('reservation.checkoutTime > :checkinTime', { checkinTime })
            .andWhere('reservation.status IN (:...activeStatuses)', {
                activeStatuses: ['pending', 'confirmed', 'checked_in']
            });

        // Exclude current reservation when editing
        if (excludeReservationId) {
            reservationQuery.andWhere('reservation.id != :excludeReservationId', { excludeReservationId });
        }

        const overlappingReservations = await reservationQuery.getMany();

        // Get completed checkout IDs to exclude from checkin list
        const completedCheckouts = await this.checkoutRepository.find({
            where: { status: 'completed' },
            select: ['checkinId'],
        });
        const completedCheckinIds = completedCheckouts
            .map(co => co.checkinId)
            .filter(id => id != null && id !== undefined);

        // Find all check-ins that overlap with the requested time range (excluding completed ones)
        const checkinQueryBuilder = this.checkinRepository
            .createQueryBuilder('checkin')
            .where('checkin.checkinTime < :checkoutTime', { checkoutTime })
            .andWhere('checkin.checkoutTime > :checkinTime', { checkinTime });

        if (completedCheckinIds.length > 0) {
            checkinQueryBuilder.andWhere('checkin.id NOT IN (:...completedIds)', {
                completedIds: completedCheckinIds,
            });
        }

        const overlappingCheckins = await checkinQueryBuilder.getMany();


        // Get room IDs that are occupied (by reservations or active check-ins only)
        const occupiedByReservation = overlappingReservations.map(res => res.roomId);
        const occupiedByCheckin = overlappingCheckins.map(c => c.roomId);
        const occupiedRoomIds = [...new Set([...occupiedByReservation, ...occupiedByCheckin])];


        // Filter out occupied rooms
        const availableRooms = allRooms.filter(room => !occupiedRoomIds.includes(room.id));


        return availableRooms;
    }
}