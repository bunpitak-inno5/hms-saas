import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { Room } from './room.entity';
import { CreateRoomDto, UpdateRoomDto } from '../../../../packages/shared/src/dto/rooms/room.dto';
import { RoomStatus } from '../../../../packages/shared/src';

interface CheckinWithGuest {
    id: string;
    roomId: string;
    guestId: string;
    licensePlate?: string;
    checkinTime: Date;
    checkoutTime: Date;
    billingType: 'daily' | 'hourly';
    guest: {
        id: string;
        name: string;
        phone?: string;
        email?: string;
        citizenId?: string;
    };
}

interface ReservationData {
    id: string;
    bookingNumber?: string;
    roomId: string;
    guestId: string;
    arrivalDate: Date;
    departureDate: Date;
    status: string;
    depositAmount?: number;
    licensePlate?: string;
    guest?: {
        id: string;
        name: string;
        phone?: string;
    };
}

export interface RoomWithGuestData extends Room {
    currentGuest?: {
        id: string;
        name: string;
        phone?: string;
        email?: string;
        citizenId?: string;
        checkinTime?: Date;
        checkoutTime?: Date;
        billingType?: 'daily' | 'hourly';
    };
    currentReservation?: {
        id: string;
        bookingNumber?: string;
        guestId: string;
        guestName: string;
        guestPhone?: string;
        arrivalDate: Date;
        departureDate: Date;
        status: string;
        totalAmount: number;
        depositAmount?: number;
        licensePlate?: string;
    };
    licensePlate?: string;
}

@Injectable()
export class RoomsService extends BaseService<Room> {
    constructor(
        @InjectRepository(Room)
        private readonly roomRepository: Repository<Room>,
    ) {
        super(roomRepository);
    }

    /**
     * Get all rooms with guest data (override base method)
     */
    async findAllWithGuests(options: { page?: number; limit?: number; } = {}) {
        const { page = 1, limit = 10 } = options;
        const skip = (page - 1) * limit;

        // Get rooms with pagination
        const [rooms, total] = await this.roomRepository.findAndCount({
            skip,
            take: limit,
            relations: ['hotel', 'roomType'],
            order: { createdAt: 'DESC' },
        });

        const roomIds = rooms.map(r => r.id);

        // ถ้าไม่มีห้อง ให้ return ทันที (หลีกเลี่ยง SQL error จาก IN ())
        if (roomIds.length === 0) {
            return {
                data: [],
                total: 0,
                page,
                limit,
                totalPages: 0,
            };
        }

        // Get completed checkin IDs to exclude (only for these rooms)
        const completedCheckouts = await this.roomRepository.manager
            .createQueryBuilder()
            .select('checkout.checkinId')
            .from('checkouts', 'checkout')
            .where('checkout.status = :status', { status: 'completed' })
            .andWhere('checkout.roomId IN (:...roomIds)', { roomIds })
            .getMany();

        const completedCheckinIds = completedCheckouts
            .map((co: any) => co.checkinId)
            .filter((id: any) => id != null);

        // Get checkins for these rooms
        const checkinQuery = this.roomRepository.manager
            .createQueryBuilder()
            .select('checkin')
            .from('checkins', 'checkin')
            .leftJoinAndSelect('checkin.guest', 'guest')
            .where('checkin.roomId IN (:...roomIds)', { roomIds });

        if (completedCheckinIds.length > 0) {
            checkinQuery.andWhere('checkin.id NOT IN (:...completedIds)', { completedIds: completedCheckinIds });
        }

        const checkins = await checkinQuery
            .orderBy('checkin.checkinTime', 'DESC')
            .getMany() as CheckinWithGuest[];

        // Get confirmed reservations
        const reservations = await this.roomRepository.manager
            .createQueryBuilder()
            .select('reservation')
            .from('reservations', 'reservation')
            .leftJoinAndSelect('reservation.guest', 'guest')
            .where('reservation.roomId IN (:...roomIds)', { roomIds })
            .andWhere('reservation.status = :status', { status: 'confirmed' })
            .getMany() as ReservationData[];

        // Map rooms with guest data
        const roomsWithGuests = rooms.map(room => {
            const checkin = checkins.find(c => c.roomId === room.id);
            const reservation = reservations.find(r => r.roomId === room.id);

            const roomWithData: RoomWithGuestData = {
                ...room,
                // Only include currentGuest if room is occupied
                currentGuest: ((room.status === 'occupied' || room.status === 'maintenance') && checkin?.guest) ? {
                    id: checkin.guest.id,
                    name: checkin.guest.name,
                    phone: checkin.guest.phone,
                    email: checkin.guest.email,
                    citizenId: checkin.guest.citizenId,
                    checkinTime: checkin.checkinTime,
                    checkoutTime: checkin.checkoutTime,
                    billingType: checkin.billingType,
                } : undefined,
                currentReservation: reservation ? {
                    id: reservation.id,
                    bookingNumber: reservation.bookingNumber || `RES-${reservation.id.slice(0, 8)}`,
                    guestId: reservation.guestId,
                    guestName: reservation.guest?.name || '',
                    guestPhone: reservation.guest?.phone || '',
                    arrivalDate: reservation.arrivalDate,
                    departureDate: reservation.departureDate,
                    status: reservation.status,
                    totalAmount: 0,
                    depositAmount: reservation.depositAmount || 0,
                    licensePlate: reservation.licensePlate || '',
                } : undefined,
                licensePlate: (room.status === 'occupied' && checkin) ? checkin.licensePlate : undefined,
            };

            return roomWithData;
        });

        return {
            data: roomsWithGuests,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }

    async findOne(id: string): Promise<Room> {
        const room = await this.roomRepository.findOne({
            where: { id },
            relations: ['hotel', 'roomType']
        });
        if (!room) {
            throw new Error(`Room with id ${id} not found`);
        }
        return room;
    }

    async findByHotel(hotelId: string): Promise<RoomWithGuestData[]> {
        const rooms = await this.roomRepository.find({
            where: { hotelId },
            relations: ['hotel', 'roomType']
        });

        const roomIds = rooms.map(r => r.id);

        // ถ้าไม่มีห้อง ให้ return array ว่าง
        if (roomIds.length === 0) {
            return [];
        }

        // Get completed checkin IDs to exclude (only for these rooms)
        const completedCheckouts = await this.roomRepository.manager
            .createQueryBuilder()
            .select('checkout.checkinId')
            .from('checkouts', 'checkout')
            .where('checkout.status = :status', { status: 'completed' })
            .andWhere('checkout.roomId IN (:...roomIds)', { roomIds })
            .getMany();

        const completedCheckinIds = completedCheckouts
            .map((co: any) => co.checkinId)
            .filter((id: any) => id != null);

        // Get latest checkin for each room
        const checkinQuery = this.roomRepository.manager
            .createQueryBuilder()
            .select('checkin')
            .from('checkins', 'checkin')
            .leftJoinAndSelect('checkin.guest', 'guest')
            .where('checkin.roomId IN (:...roomIds)', { roomIds });

        if (completedCheckinIds.length > 0) {
            checkinQuery.andWhere('checkin.id NOT IN (:...completedIds)', { completedIds: completedCheckinIds });
        }

        const checkins = await checkinQuery
            .orderBy('checkin.checkinTime', 'DESC')
            .getMany() as CheckinWithGuest[];

        // Get confirmed reservations
        const reservations = await this.roomRepository.manager
            .createQueryBuilder()
            .select('reservation')
            .from('reservations', 'reservation')
            .leftJoinAndSelect('reservation.guest', 'guest')
            .where('reservation.roomId IN (:...roomIds)', { roomIds })
            .andWhere('reservation.status = :status', { status: 'confirmed' })
            .getMany() as ReservationData[];

        // Map rooms with guest data
        return rooms.map(room => {
            const checkin = checkins.find(c => c.roomId === room.id);
            const reservation = reservations.find(r => r.roomId === room.id);

            const roomWithData: RoomWithGuestData = {
                ...room,
                // Only include currentGuest if room is occupied
                currentGuest: (room.status === 'occupied' && checkin?.guest) ? {
                    id: checkin.guest.id,
                    name: checkin.guest.name,
                    phone: checkin.guest.phone,
                    email: checkin.guest.email,
                    citizenId: checkin.guest.citizenId,
                    checkinTime: checkin.checkinTime,
                    checkoutTime: checkin.checkoutTime,
                } : undefined,
                currentReservation: reservation ? {
                    id: reservation.id,
                    bookingNumber: reservation.bookingNumber || `RES-${reservation.id.slice(0, 8)}`,
                    guestId: reservation.guestId,
                    guestName: reservation.guest?.name || '',
                    guestPhone: reservation.guest?.phone || '',
                    arrivalDate: reservation.arrivalDate,
                    departureDate: reservation.departureDate,
                    status: reservation.status,
                    totalAmount: 0,
                    depositAmount: reservation.depositAmount || 0,
                    licensePlate: reservation.licensePlate || '',
                } : undefined,
                licensePlate: (room.status === 'occupied' && checkin) ? checkin.licensePlate : undefined,
            };

            return roomWithData;
        });
    }

    async findByStatus(status: string): Promise<Room[]> {
        return await this.roomRepository.find({
            where: { status },
            relations: ['hotel', 'roomType']
        });
    }

    async findByFloor(hotelId: string, floor: number): Promise<Room[]> {
        return await this.roomRepository.find({
            where: { hotelId, floor },
            relations: ['hotel', 'roomType']
        });
    }

    async createRoom(createRoomDto: CreateRoomDto): Promise<Room> {
        // Check if room number already exists in the same hotel
        const existingRoom = await this.roomRepository.findOne({
            where: {
                hotelId: createRoomDto.hotelId,
                number: createRoomDto.number,
            }
        });

        if (existingRoom) {
            throw new ConflictException(`เลขห้อง ${createRoomDto.number} มีอยู่ในระบบแล้ว`);
        }

        const room = await this.create(createRoomDto);
        // Load roomType relation after creation
        return await this.roomRepository.findOne({
            where: { id: room.id },
            relations: ['roomType']
        });
    }

    async updateRoom(id: string, updateRoomDto: UpdateRoomDto): Promise<Room> {
        // If updating room number, check if new number already exists
        if (updateRoomDto.number) {
            const room = await this.roomRepository.findOne({ where: { id } });
            if (!room) {
                throw new Error('Room not found');
            }

            const existingRoom = await this.roomRepository.findOne({
                where: {
                    hotelId: room.hotelId,
                    number: updateRoomDto.number,
                }
            });

            if (existingRoom && existingRoom.id !== id) {
                throw new ConflictException(`เลขห้อง ${updateRoomDto.number} มีอยู่ในระบบแล้ว`);
            }
        }

        return await this.update(id, updateRoomDto);
    }

    async updateRoomStatus(id: string, status: string): Promise<Room> {
        try {
            const room = await this.roomRepository.findOne({ where: { id } });
            if (!room) {
                throw new Error('Room not found');
            }
            if (status === RoomStatus.OCCUPIED) {
                room.isReady = false;
            }
            room.status = status;
            room.updatedAt = new Date();
            return await this.roomRepository.save(room);
        }
        catch (error) {
            console.error('Error updating room status:', error);
            throw error;
        }
    }

    async updateRoomCleanStatus(id: string, status: string): Promise<Room> {
        try {
            const room = await this.roomRepository.findOne({ where: { id } });
            if (!room) {
                throw new Error('Room not found');
            }
            room.cleanStatus = status;
            room.updatedAt = new Date();
            return await this.roomRepository.save(room);
        }
        catch (error) {
            console.error('Error updating room status:', error);
            throw error;
        }
    }

    /**
     * Soft delete room
     * ลบห้องแบบ soft delete (ไม่ลบข้อมูลจริง แค่เซ็ต deletedAt)
     * ข้อมูล relations (reservations, checkins, housekeeping) จะยังคงอยู่
     */
    async softDelete(id: string): Promise<void> {
        const room = await this.roomRepository.findOne({ where: { id } });
        if (!room) {
            throw new Error('Room not found');
        }

        // ตรวจสอบว่าห้องมีแขกอยู่หรือไม่
        if (room.status === 'occupied') {
            throw new ConflictException('ไม่สามารถลบห้องที่มีแขกพักอยู่ได้');
        }

        // ตรวจสอบว่ามีการจองในอนาคตหรือไม่
        const futureReservations = await this.roomRepository.manager
            .createQueryBuilder()
            .select('reservation')
            .from('reservations', 'reservation')
            .where('reservation.roomId = :roomId', { roomId: id })
            .andWhere('reservation.arrivalDate > :now', { now: new Date() })
            .andWhere('reservation.status IN (:...statuses)', { statuses: ['pending', 'confirmed'] })
            .getCount();

        if (futureReservations > 0) {
            throw new ConflictException('ไม่สามารถลบห้องที่มีการจองในอนาคตได้');
        }

        // Soft delete - TypeORM จะเซ็ต deletedAt อัตโนมัติ
        await this.roomRepository.softDelete(id);
    }

    /**
     * Restore soft deleted room
     * กู้คืนห้องที่ถูก soft delete
     */
    async restore(id: string): Promise<Room> {
        await this.roomRepository.restore(id);
        const room = await this.roomRepository.findOne({
            where: { id },
            withDeleted: true // ต้องใช้ withDeleted เพื่อหาห้องที่ถูก soft delete
        });
        if (!room) {
            throw new Error('Room not found');
        }
        return room;
    }

    /**
     * Find all rooms including soft deleted
     * หาห้องทั้งหมดรวมทั้งที่ถูก soft delete
     */
    async findAllIncludingDeleted(): Promise<Room[]> {
        return await this.roomRepository.find({
            withDeleted: true,
            relations: ['hotel', 'roomType'],
            order: { createdAt: 'DESC' }
        });
    }
}