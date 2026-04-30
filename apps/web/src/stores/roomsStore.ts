import { makeAutoObservable } from 'mobx';
import type { RoomResponseDto, RoomWithDetails } from '@hms/shared';
import { RoomStatus, CleanStatus, MaintenanceStatus } from '@hms/shared';
import { RoomStatusMapper, CleanStatusMapper } from '../utils/roomStatusMapper';

// Re-export RoomWithDetails from shared for backwards compatibility
export type { RoomWithDetails };

class RoomsStore {
    rooms: RoomWithDetails[] = [];

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // ============================================
    // Computed Values (Getters)
    // ============================================

    get roomCount() {
        return this.rooms.length;
    }

    getRoomById(id: string) {
        return this.rooms.find(r => r.id === id);
    }

    getRoomByNumber(roomNumber: string) {
        return this.rooms.find(r => r.number === roomNumber);
    }

    getRoomsByStatus(status: RoomStatus) {
        return this.rooms.filter(r => r.status === status);
    }

    getRoomsByFloor(floor: number) {
        return this.rooms.filter(r => r.floor === floor);
    }

    getRoomsByCleanStatus(cleanStatus: CleanStatus) {
        return this.rooms.filter(r => r.cleanStatus === cleanStatus);
    }

    /**
     * Room Statistics
     */
    get roomStats() {
        const total = this.rooms.length;
        const available = this.rooms.filter(r => r.status === RoomStatus.AVAILABLE).length;
        const occupied = this.rooms.filter(r => r.status === RoomStatus.OCCUPIED).length;
        // Note: 'reserved' count moved to separate method based on date
        const maintenance = this.rooms.filter(r => r.status === RoomStatus.MAINTENANCE).length;
        const outOfOrder = this.rooms.filter(r => r.status === RoomStatus.OUT_OF_ORDER).length;

        // Clean status stats
        const clean = this.rooms.filter(r => r.cleanStatus === CleanStatus.CLEAN).length;
        const dirty = this.rooms.filter(r => r.cleanStatus === CleanStatus.DIRTY).length;
        const cleaning = this.rooms.filter(r => r.cleanStatus === CleanStatus.CLEANING).length;
        const inspected = this.rooms.filter(r => r.cleanStatus === CleanStatus.INSPECTED).length;

        return {
            total,
            available,
            occupied,
            maintenance,
            outOfOrder,
            clean,
            dirty,
            cleaning,
            inspected,
            occupancyRate: total > 0 ? Math.round((occupied / total) * 100) : 0
        };
    }

    // ============================================
    // Actions (State Setters Only)
    // ============================================

    setRooms(rooms: RoomWithDetails[]) {
        this.rooms = rooms;
    }

    addRoom(room: RoomWithDetails) {
        this.rooms.push(room);
    }

    updateRoomInStore(roomId: string, updates: Partial<RoomWithDetails>) {
        const room = this.rooms.find(r => r.id === roomId);
        if (room) {
            Object.assign(room, updates);
            room.updatedAt = new Date().toISOString();
        }
    }

    removeRoom(roomId: string) {
        this.rooms = this.rooms.filter(r => r.id !== roomId);
    }

    reset() {
        this.rooms = [];
    }

    // ============================================
    // Utility Methods (Data Mapping)
    // ============================================

    /**
     * Map API response to RoomWithDetails array
     */
    mapApiRoomsToStore(apiRooms: RoomResponseDto[]): RoomWithDetails[] {
        return apiRooms.map(apiRoom => this.mapApiRoomToStore(apiRoom));
    }

    /**
     * Map single API room to RoomWithDetails
     */
    mapApiRoomToStore(apiRoom: RoomResponseDto): RoomWithDetails {
        // Cast to access extra fields from API
        const roomData = apiRoom as unknown as {
            currentGuest?: { id: string; name: string; phone?: string; email?: string; };
            currentReservation?: {
                id: string;
                guestId: string;
                guestName?: string;
                arrivalDate: string;
                departureDate: string;
                status: string;
                totalAmount: number;
                depositAmount?: number;
                licensePlate?: string;
            };
            licensePlate?: string;
        };

        return {
            id: apiRoom.id,
            hotelId: apiRoom.hotelId,
            number: apiRoom.number,
            roomTypeId: apiRoom.roomTypeId,
            floor: apiRoom.floor,
            status: RoomStatusMapper.fromApi(apiRoom.status),
            cleanStatus: CleanStatusMapper.fromApi(apiRoom.cleanStatus),
            maintenanceStatus: MaintenanceStatus.NONE,
            isReady: apiRoom.isReady ?? false,
            createdAt: apiRoom.createdAt.toString(),
            updatedAt: apiRoom.updatedAt.toString(),
            roomType: apiRoom.roomType ? {
                id: apiRoom.roomType.id,
                hotelId: apiRoom.roomType.hotelId,
                code: apiRoom.roomType.code,
                name: apiRoom.roomType.name,
                nameEn: apiRoom.roomType.nameEn,
                capacity: apiRoom.roomType.capacity,
                basePrice: apiRoom.roomType.basePrice,
                pricePerHour: apiRoom.roomType.pricePerHour,
                isActive: apiRoom.roomType.isActive,
                createdAt: apiRoom.roomType.createdAt.toString(),
                updatedAt: apiRoom.updatedAt.toString(),
                promotionBasePrice: apiRoom.roomType.promotionBasePrice,
                temporaryPrice: apiRoom.roomType.temporaryPrice,
                promotionPricePerHour: apiRoom.roomType.promotionPricePerHour,
                promotionTemporaryPrice: apiRoom.roomType.promotionTemporaryPrice,
                guestPerRoom: apiRoom.roomType.guestPerRoom,
                pricePerExtraGuest: apiRoom.roomType.pricePerExtraGuest,
            } : undefined,
            currentGuest: roomData.currentGuest,
            currentReservation: roomData.currentReservation,
            licensePlate: roomData.licensePlate,
        };
    }
}

export const roomsStore = new RoomsStore();
