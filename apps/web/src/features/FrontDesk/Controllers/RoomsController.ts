import { roomsStore } from '@/stores/roomsStore';
import { roomsService } from '../Services/roomsService';
import type { CreateRoomDto, UpdateRoomDto, RoomWithDetails } from '@hms/shared';
import { RoomStatus, CleanStatus } from '@hms/shared';
import { RoomStatusMapper, CleanStatusMapper } from '@/utils/roomStatusMapper';


class RoomsController {
    /**
     * Fetch all rooms from API and update store
     */
    async fetchRooms(): Promise<void> {
        try {
            const response = await roomsService.getAll({ limit: 1000 });
            const rooms = roomsStore.mapApiRoomsToStore(response.data);
            roomsStore.setRooms(rooms);
        } catch (error) {
            console.error('Failed to fetch rooms:', error);
            throw error;
        }
    }

    /**
     * Update room status
     */
    async updateRoomStatus(
        roomId: string,
        status: RoomStatus,
        cleaningStatus: string
    ): Promise<void> {
        try {
            const apiStatus = RoomStatusMapper.toApi(status);
            await roomsService.updateStatus(roomId, apiStatus, cleaningStatus);

            // Update store
            const room = roomsStore.getRoomById(roomId);
            if (room) {
                // ถ้าเปลี่ยนเป็น MAINTENANCE → เก็บสถานะเดิมไว้
                if (status === RoomStatus.MAINTENANCE && room.status !== RoomStatus.MAINTENANCE) {
                    roomsStore.updateRoomInStore(roomId, {
                        status,
                        previousStatus: room.status,
                        previousCleanStatus: room.cleanStatus,
                    });
                } else {
                    roomsStore.updateRoomInStore(roomId, { status });
                }
            }
        } catch (error) {
            console.error('Failed to update room status:', error);
            throw error;
        }
    }

    /**
     * Update room clean status
     */
    async updateCleanStatus(roomId: string, cleanStatus: CleanStatus): Promise<void> {
        try {
            const apiStatus = CleanStatusMapper.toApi(cleanStatus);
            await roomsService.updateCleanStatus(roomId, apiStatus);
            roomsStore.updateRoomInStore(roomId, { cleanStatus });
        } catch (error) {
            console.error('Failed to update clean status:', error);
            throw error;
        }
    }

    /**
     * Create new room
     */
    async createRoom(data: CreateRoomDto): Promise<void> {
        try {
            const apiRoom = await roomsService.create(data);
            const roomWithDetails = roomsStore.mapApiRoomToStore(apiRoom);
            roomsStore.addRoom(roomWithDetails);
        } catch (error) {
            console.error('Failed to create room:', error);
            throw error;
        }
    }

    /**
     * Update room
     */
    async updateRoom(roomId: string, data: UpdateRoomDto): Promise<void> {
        try {
            await roomsService.update(roomId, data);

            // Update store directly - status mapping will be handled by store
            roomsStore.updateRoomInStore(roomId, data as Partial<RoomWithDetails>);
        } catch (error) {
            console.error('Failed to update room:', error);
            throw error;
        }
    }

    /**
     * Finish maintenance and restore appropriate status
     */
    async finishMaintenance(roomId: string): Promise<void> {
        try {
            const room = roomsStore.getRoomById(roomId);
            if (!room) {
                throw new Error('ไม่พบห้องที่ต้องการอัปเดต');
            }

            let newStatus = RoomStatus.AVAILABLE;
            let newCleanStatus = CleanStatus.DIRTY;

            // กรณีที่ 1: มีสถานะเดิมที่เก็บไว้
            if (room.previousStatus) {
                // กรณีพิเศษ: สถานะเดิมเป็น OCCUPIED แต่แขกเช็คเอาท์ไปแล้ว
                if (room.previousStatus === RoomStatus.OCCUPIED && !room.currentGuest) {
                    newStatus = RoomStatus.AVAILABLE;
                    newCleanStatus = CleanStatus.DIRTY;
                } else {
                    // กรณีปกติ: กลับไปสถานะเดิม
                    newStatus = room.previousStatus;
                    newCleanStatus = room.previousCleanStatus || CleanStatus.DIRTY;
                }
            } else {
                // กรณีที่ 2: ไม่มีสถานะเดิม
                if (room.currentGuest || room.currentReservation?.status === 'checked-in') {
                    newStatus = RoomStatus.OCCUPIED;
                    newCleanStatus = CleanStatus.CLEAN;
                } else {
                    newStatus = RoomStatus.AVAILABLE;
                    newCleanStatus = CleanStatus.DIRTY;
                }
            }

            roomsStore.updateRoomInStore(roomId, {
                status: newStatus,
                cleanStatus: newCleanStatus,
                maintenanceStatus: undefined,
                previousStatus: undefined,
                previousCleanStatus: undefined,
            });
        } catch (error) {
            console.error('Failed to finish maintenance:', error);
            throw error;
        }
    }

    /**
     * Delete room
     */
    async deleteRoom(roomId: string): Promise<void> {
        try {
            await roomsService.delete(roomId);
            roomsStore.removeRoom(roomId);
        } catch (error) {
            console.error('Failed to delete room:', error);
            throw error;
        }
    }
}

export const roomsController = new RoomsController();
