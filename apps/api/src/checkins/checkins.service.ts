import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { Checkin } from './checkin.entity';
import { Reservation } from '../reservations/reservation.entity';
import { Checkout } from '../checkouts/checkout.entity';
import { Hotel } from '../hotels/hotel.entity';
import { CreateCheckinDto, UpdateCheckinDto } from '../../../../packages/shared/src/dto/checkins/checkin.dto';
import { IPaginationOptions, IPaginationResult } from '../common/interfaces/pagination.interface';
import { applyHotelCheckinTime, applyHotelCheckoutTime } from '../common/utils/hotelTimeHelper';
import { RoomStatus, UpdateGuestDto } from '../../../../packages/shared/src';

@Injectable()
export class CheckinsService extends BaseService<Checkin> {
    constructor(
        @InjectRepository(Checkin)
        private readonly checkinRepository: Repository<Checkin>,
        @InjectRepository(Reservation)
        private readonly reservationRepository: Repository<Reservation>,
        @InjectRepository(Checkout)
        private readonly checkoutRepository: Repository<Checkout>,
        @InjectRepository(Hotel)
        private readonly hotelRepository: Repository<Hotel>,
    ) {
        super(checkinRepository);
    }

    /**
     * Override findAll to exclude checkins that have completed checkouts
     */
    async findAll(options: IPaginationOptions = {}): Promise<IPaginationResult<Checkin>> {
        const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC', date } = options;
        const skip = (page - 1) * limit;

        // When filtering by date, count actual check-ins on that day (include completed)
        const filterByDate = !!date;

        // Get all completed checkout IDs (only needed when NOT filtering by date)
        const completedCheckinIds: string[] = [];
        if (!filterByDate) {
            const completedCheckouts = await this.checkoutRepository.find({
                where: { status: 'completed' },
                select: ['checkinId'],
            });
            completedCheckinIds.push(
                ...completedCheckouts.map(co => co.checkinId).filter(id => id != null)
            );
        }

        // Query checkins
        const queryBuilder = this.checkinRepository
            .createQueryBuilder('checkin')
            .leftJoinAndSelect('checkin.reservation', 'reservation')
            .leftJoinAndSelect('checkin.guest', 'guest')
            .leftJoinAndSelect('checkin.room', 'room')
            .leftJoinAndSelect('checkin.registeredByUser', 'registeredByUser');

        if (filterByDate) {
            // Filter by the date the check-in was created (actual check-in day)
            queryBuilder.where(
                "DATE((checkin.createdAt AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') = :date",
                { date }
            );
        } else if (completedCheckinIds.length > 0) {
            // Exclude completed checkins when browsing active list
            queryBuilder.where('checkin.id NOT IN (:...completedIds)', {
                completedIds: completedCheckinIds,
            });
        }

        const [data, total] = await queryBuilder
            .orderBy(`checkin.${sortBy}`, sortOrder as 'ASC' | 'DESC')
            .skip(skip)
            .take(limit)
            .getManyAndCount();

        return {
            data,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }

    async findByReservation(reservationId: string): Promise<Checkin[]> {
        return await this.checkinRepository.find({
            where: { reservationId },
            relations: ['reservation', 'guest', 'room', 'registeredByUser']
        });
    }

    async findByGuest(guestId: string): Promise<Checkin> {
        return await this.checkinRepository.findOne({
            where: { guestId },
            relations: ['reservation', 'guest', 'room', 'registeredByUser']
        });
    }

    async findByRoom(roomId: string): Promise<Checkin[]> {
        return await this.checkinRepository.find({
            where: { roomId },
            relations: ['reservation', 'guest', 'room', 'registeredByUser']
        });
    }

    async createCheckin(createCheckinDto: CreateCheckinDto): Promise<Checkin> {
        const billingType = createCheckinDto.billingType || 'daily';
        let checkinTime: Date;
        let checkoutTime: Date;


        // If checking in from reservation, fetch actual reservation data to ensure accuracy
        let reservation = null;
        if (createCheckinDto.reservationId) {
            reservation = await this.reservationRepository.findOne({
                where: { id: createCheckinDto.reservationId }
            });

            if (reservation) {
                // Use reservation times from DB (authoritative source)
                checkinTime = new Date(reservation.checkinTime);
                checkoutTime = new Date(reservation.checkoutTime);

            } else {
                // Fallback to provided times if reservation not found
                checkinTime = new Date(createCheckinDto.checkinTime);
                checkoutTime = new Date(createCheckinDto.checkoutTime);
            }
        } else if (createCheckinDto.checkinTime && createCheckinDto.checkoutTime) {
            // Use provided times if available (walk-in)
            checkinTime = new Date(createCheckinDto.checkinTime);
            checkoutTime = new Date(createCheckinDto.checkoutTime);


        } else {
            // Fallback: Calculate based on billingType (for legacy or missing data)
            // Get hotel settings for default times
            const hotel = await this.hotelRepository.findOne({ where: {} });
            const hotelCheckinTime = hotel?.checkinTime || '14:00:00';
            const hotelCheckoutTime = hotel?.checkoutTime || '12:00:00';
            const hotelTimezone = hotel?.timezone || 'Asia/Bangkok';
            const [defaultCheckinHour] = hotelCheckinTime.split(':').map(Number);

            if (billingType === 'daily') {
                // Daily walk-in: now → checkout time next day
                checkinTime = new Date();

                // If check-in before hotel's default check-in time, set to default time today
                const hours = checkinTime.getHours();
                if (hours < defaultCheckinHour) {
                    applyHotelCheckinTime(checkinTime, hotelCheckinTime, hotelTimezone);
                }

                // Checkout: hotel's default checkout time next day
                checkoutTime = new Date(checkinTime);
                checkoutTime.setDate(checkoutTime.getDate() + 1);
                applyHotelCheckoutTime(checkoutTime, hotelCheckoutTime, hotelTimezone);
            } else {
                // Hourly walk-in: default now + 24 hours max
                checkinTime = new Date();
                checkoutTime = new Date(checkinTime.getTime() + 24 * 60 * 60 * 1000);
            }
        }

        // 1. Check for overlapping reservations (confirmed only)
        // Logic: ทับกันถ้า max(start1, start2) < min(end1, end2)
        // ยกเว้นกรณีที่เวลาติดกันพอดี (เช่น checkout1 = checkin2)
        const reservationQueryBuilder = this.reservationRepository
            .createQueryBuilder('reservation')
            .where('reservation.roomId = :roomId', { roomId: createCheckinDto.roomId })
            .andWhere('reservation.status = :status', { status: 'confirmed' });

        // Don't check against own reservation if checking in from reservation
        if (createCheckinDto.reservationId) {
            reservationQueryBuilder.andWhere('reservation.id != :reservationId', {
                reservationId: createCheckinDto.reservationId
            });
        }

        const allReservations = await reservationQueryBuilder.getMany();

        // Filter overlapping in code to handle edge cases properly
        const overlappingReservations = allReservations.filter(res => {
            const resCheckin = new Date(res.checkinTime).getTime();
            const resCheckout = new Date(res.checkoutTime).getTime();
            const newCheckin = checkinTime.getTime();
            const newCheckout = checkoutTime.getTime();

            // Calculate overlap
            const overlapStart = Math.max(resCheckin, newCheckin);
            const overlapEnd = Math.min(resCheckout, newCheckout);
            const overlapMs = overlapEnd - overlapStart;

            // Only consider as overlapping if overlap > 1 second (1000ms)
            return overlapMs > 1000;
        });


        // 2. Determine completed Checkin IDs to exclude
        const completedCheckouts = await this.checkoutRepository.find({
            where: { status: 'completed' },
            select: ['checkinId'],
        });
        const completedCheckinIds = completedCheckouts
            .map(co => co.checkinId)
            .filter(id => id != null && id !== undefined);

        // 3. Check for overlapping checkins (excluding those with completed checkouts)
        // Logic: Same as reservations, check overlap in code
        const checkinQueryBuilder = this.checkinRepository
            .createQueryBuilder('checkin')
            .where('checkin.roomId = :roomId', { roomId: createCheckinDto.roomId });

        if (completedCheckinIds.length > 0) {
            checkinQueryBuilder.andWhere('checkin.id NOT IN (:...completedIds)', {
                completedIds: completedCheckinIds,
            });
        }

        const allCheckins = await checkinQueryBuilder.getMany();

        // Filter overlapping in code
        const overlappingCheckins = allCheckins.filter(chk => {
            const chkCheckin = new Date(chk.checkinTime).getTime();
            const chkCheckout = new Date(chk.checkoutTime).getTime();
            const newCheckin = checkinTime.getTime();
            const newCheckout = checkoutTime.getTime();

            const overlapStart = Math.max(chkCheckin, newCheckin);
            const overlapEnd = Math.min(chkCheckout, newCheckout);
            const overlapMs = overlapEnd - overlapStart;

            return overlapMs > 1000;
        });

        const overlappingCheckinsCount = overlappingCheckins.length;

        if (overlappingReservations.length > 0 || overlappingCheckinsCount > 0) {
            const conflicts = [];

            if (overlappingReservations.length > 0) {
                conflicts.push(`มีการจองห้องนี้แล้ว (confirmed) ${overlappingReservations.length} รายการ:`);
                overlappingReservations.forEach(res => {
                    // Assuming res.checkinTime/checkoutTime might be Date objects or ISO strings
                    const checkin = (res.checkinTime instanceof Date ? res.checkinTime : new Date(res.checkinTime)).toLocaleString('th-TH');
                    const checkout = (res.checkoutTime instanceof Date ? res.checkoutTime : new Date(res.checkoutTime)).toLocaleString('th-TH');
                    conflicts.push(`  • ${res.bookingNumber}: ${checkin} - ${checkout}`);
                });
            }

            if (overlappingCheckinsCount > 0) {
                conflicts.push(`มีแขกเช็คอินอยู่ในห้องนี้แล้ว ${overlappingCheckinsCount} รายการ (ยังไม่เช็คเอาต์สมบูรณ์)`);
            }

            throw new BadRequestException(
                `ไม่สามารถเช็คอินได้ มีการจองหรือแขกอยู่ในห้องแล้ว:\n${conflicts.join('\n')}`
            );
        }


        const checkin = await this.create({
            ...createCheckinDto,
            billingType,
            checkinTime,
            checkoutTime,
        });

        // Update reservation status to checked_in if reservationId exists
        if (createCheckinDto.reservationId) {
            await this.reservationRepository.update(
                { id: createCheckinDto.reservationId },
                { status: 'checked_in' }
            );
        }

        return checkin;
    }

    async updateCheckin(id: string, updateCheckinDto: UpdateCheckinDto): Promise<Checkin> {
        // Get current checkin to compare changes
        const currentCheckin = await this.checkinRepository.findOne({ where: { id } });
        if (!currentCheckin) {
            throw new BadRequestException('Check-in not found');
        }

        // If checkoutTime is being changed, validate against overlapping reservations
        if (updateCheckinDto.checkoutTime && updateCheckinDto.checkoutTime !== currentCheckin.checkoutTime) {
            const newCheckoutTime = new Date(updateCheckinDto.checkoutTime);
            const checkinTime = currentCheckin.checkinTime;


            // Check for overlapping reservations (confirmed only)
            const overlappingReservations = await this.reservationRepository
                .createQueryBuilder('reservation')
                .where('reservation.roomId = :roomId', { roomId: currentCheckin.roomId })
                .andWhere('reservation.checkinTime < :checkoutTime', { checkoutTime: newCheckoutTime })
                .andWhere('reservation.checkoutTime > :checkinTime', { checkinTime })
                .andWhere('reservation.status = :status', { status: 'confirmed' })
                .getMany();

            // Check for overlapping checkins (other guests in the same room)
            const overlappingCheckins = await this.checkinRepository
                .createQueryBuilder('checkin')
                .where('checkin.roomId = :roomId', { roomId: currentCheckin.roomId })
                .andWhere('checkin.id != :currentId', { currentId: id }) // Exclude current checkin
                .andWhere('checkin.checkinTime < :checkoutTime', { checkoutTime: newCheckoutTime })
                .andWhere('checkin.checkoutTime > :checkinTime', { checkinTime })
                .getMany();

            // Update Guest 
            const guestUpdateData: UpdateGuestDto = {};
            if (updateCheckinDto.guest) {
                if (updateCheckinDto.guest.name) {
                    guestUpdateData.name = updateCheckinDto.guest.name;
                }
                if (updateCheckinDto.guest.phone) {
                    guestUpdateData.phone = updateCheckinDto.guest.phone;
                }
                if (updateCheckinDto.guest.email) {
                    guestUpdateData.email = updateCheckinDto.guest.email;
                }
                if (updateCheckinDto.guest.citizenId) {
                    guestUpdateData.citizenId = updateCheckinDto.guest.citizenId;
                }

                if (Object.keys(guestUpdateData).length > 0) {
                    await this.checkinRepository.manager.getRepository('Guest').update(
                        { id: currentCheckin.guestId },
                        guestUpdateData
                    );
                }
            }
            delete updateCheckinDto.guest;

            if (overlappingReservations.length > 0 || overlappingCheckins.length > 0) {
                const conflicts = [];

                if (overlappingReservations.length > 0) {
                    conflicts.push(`มีการจองห้องนี้แล้ว ${overlappingReservations.length} รายการ`);
                    overlappingReservations.forEach(res => {
                        conflicts.push(`- การจอง ${res.bookingNumber}: ${res.checkinTime.toISOString()} ถึง ${res.checkoutTime.toISOString()}`);
                    });
                }

                if (overlappingCheckins.length > 0) {
                    conflicts.push(`มีแขกเช็คอินอยู่ในห้องนี้แล้ว ${overlappingCheckins.length} รายการ`);
                }

                throw new BadRequestException(
                    `ไม่สามารถเปลี่ยนวันเช็คเอาต์ได้ เนื่องจากมีการจองหรือแขกอยู่ในห้องนี้แล้ว:\n${conflicts.join('\n')}`
                );
            }


        }

        return await this.update(id, updateCheckinDto);
    }

    async cancelCheckin(id: string): Promise<void> {
        const checkin = await this.checkinRepository.findOne({ where: { id } });
        if (!checkin) {
            throw new BadRequestException('Check-in not found');
        }


        // เช็คว่าทำ checkout อยู่หรือไม่
        const existingCheckout = await this.checkoutRepository.findOne({
            where: { checkinId: id }
        });

        if (existingCheckout) {
            await this.checkinRepository.manager.getRepository('Checkout').update(
                { id: existingCheckout.id },
                { status: 'cancelled' }
            );
        }

        // เช็ค Order
        const order = await this.checkinRepository.manager.getRepository('Order').findOne({
            where: { checkinId: id },
            relations: ['items']
        });

        if (order) {
            // ลบ Order Items ก่อน
            await this.checkinRepository.manager.getRepository('OrderItem').softDelete(
                { orderId: order.id }
            );

            // ลบ Order
            await this.checkinRepository.manager.getRepository('Order').softDelete(
                { id: order.id }
            );
        }

        // If linked to a reservation, revert its status to 'confirmed'
        if (checkin.reservationId) {
            await this.reservationRepository.update(
                { id: checkin.reservationId },
                { status: 'confirmed' }
            );
        }

        // Delete the check-in record
        await this.checkinRepository.softDelete({ id });

        await this.checkinRepository.manager.getRepository('Room').update(
            { id: checkin.roomId },
            { status: RoomStatus.AVAILABLE }
        );

        // การจอง
        const reservation = await this.reservationRepository.findOne({
            where: { guestId: checkin.guestId }
        });

        if (reservation) {
            await this.checkinRepository.manager.getRepository('Guest').softDelete(
                { id: checkin.guestId }
            );
        }


    }
}