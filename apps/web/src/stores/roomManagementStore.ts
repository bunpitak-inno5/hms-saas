import { makeAutoObservable } from 'mobx';
import { roomsStore, type RoomWithDetails } from './roomsStore';
import { RoomStatus } from '@hms/shared';
import type { UIRoomStatus } from '@/constants/FrontDesk/roomStatus';
import { getUIRoomStatus } from '@/constants/FrontDesk/roomStatus';

export type GridSize = 'xsmall' | 'small' | 'medium' | 'large';

export interface QuickActionType {
    id: string;
    label: string;
    icon: string;
    action: (room: RoomWithDetails) => void;
    condition?: (room: RoomWithDetails) => boolean;
    color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info' | string;
}

/**
 * Room Management Store
 * UI State สำหรับหน้า Room Management (Front Desk)
 * เก็บ: Filters, Grid Size, Selection, Computed Lists
 * ไม่เก็บ: Business Logic, Navigation, API Calls
 */
class RoomManagementStore {
    // UI State
    gridSize: GridSize = 'medium';
    statusFilter: UIRoomStatus | 'all' = 'all';
    roomTypeFilter: string | 'all' = 'all';
    searchQuery = '';

    // Selection State
    selectedRoom: RoomWithDetails | null = null;
    showRoomDetail = false;

    // Dialog States
    showMaintenanceDialog = false;
    maintenanceRoomId: string | null = null;

    showTransferDialog = false;
    transferFromRoomId: string | null = null;

    showReservationDialog = false;
    reservationRoomId: string | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // ============================================
    // Computed Values
    // ============================================

    /**
     * Get rooms from Global RoomsStore
     */
    get rooms() {
        return roomsStore.rooms;
    }

    /**
     * Get room stats from RoomsStore and map to UI stats
     */
    get roomStats() {
        const storeStats = roomsStore.roomStats;

        // Calculate UI stats from rooms
        const vacant = this.rooms.filter(r =>
            r.status === RoomStatus.AVAILABLE &&
            (r.cleanStatus === 'clean' || r.cleanStatus === 'inspected')
        ).length;

        const occupied = this.rooms.filter(r => r.status === RoomStatus.OCCUPIED).length;

        const pending_cleaning = this.rooms.filter(r =>
            r.status === RoomStatus.AVAILABLE && r.cleanStatus === 'dirty'
        ).length;

        const cleaning = this.rooms.filter(r =>
            r.status === RoomStatus.AVAILABLE && r.cleanStatus === 'cleaning'
        ).length;

        const maintenance = this.rooms.filter(r => r.status === RoomStatus.MAINTENANCE).length;

        return {
            total: storeStats.total,
            vacant,
            occupied,
            pending_cleaning,
            cleaning,
            maintenance,
            occupancyRate: storeStats.occupancyRate
        };
    }

    /**
     * Filtered rooms (apply UI filters)
     */
    get filteredRooms() {
        // Ensure rooms is always an array
        const rooms = this.rooms || [];
        let filtered = [...rooms];

        // Status filter
        if (this.statusFilter !== 'all') {
            filtered = filtered.filter(room => getUIRoomStatus(room) === this.statusFilter);
        }

        // Room type filter
        if (this.roomTypeFilter !== 'all') {
            filtered = filtered.filter(room => room.roomTypeId === this.roomTypeFilter);
        }

        // Search filter
        if (this.searchQuery.trim()) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(room =>
                room.number.toLowerCase().includes(query) ||
                room.roomType?.name?.toLowerCase().includes(query) ||
                room.roomType?.nameEn?.toLowerCase().includes(query) ||
                room.currentGuest?.name?.toLowerCase().includes(query)
            );
        }

        // Sort by room number (natural sort)
        const sorted = filtered.slice().sort((a, b) => {
            const parseRoomNumber = (number: string) => {
                const match = number.match(/^(\d+)(.*)$/);
                if (match) {
                    return {
                        num: parseInt(match[1], 10),
                        suffix: match[2]
                    };
                }
                return { num: 0, suffix: number };
            };

            const aData = parseRoomNumber(a.number);
            const bData = parseRoomNumber(b.number);

            if (aData.num !== bData.num) {
                return aData.num - bData.num;
            }
            return aData.suffix.localeCompare(bData.suffix);
        });

        return sorted;
    }

    // ============================================
    // Actions (Setters Only)
    // ============================================

    setGridSize(size: GridSize) {
        this.gridSize = size;
    }

    setStatusFilter(status: UIRoomStatus | 'all') {
        this.statusFilter = status;
    }

    setRoomTypeFilter(roomTypeId: string | 'all') {
        this.roomTypeFilter = roomTypeId;
    }

    setSearchQuery(query: string) {
        this.searchQuery = query;
    }

    clearFilters() {
        this.statusFilter = 'all';
        this.roomTypeFilter = 'all';
        this.searchQuery = '';
    }

    // Room Detail Modal
    openRoomDetail(room: RoomWithDetails) {
        this.selectedRoom = room;
        this.showRoomDetail = true;
    }

    closeRoomDetail() {
        this.selectedRoom = null;
        this.showRoomDetail = false;
    }

    // Maintenance Dialog
    openMaintenanceDialog(roomId: string) {
        this.maintenanceRoomId = roomId;
        this.showMaintenanceDialog = true;
    }

    closeMaintenanceDialog() {
        this.maintenanceRoomId = null;
        this.showMaintenanceDialog = false;
    }

    // Transfer Dialog
    openTransferDialog(roomId: string) {
        this.transferFromRoomId = roomId;
        this.showTransferDialog = true;
    }

    closeTransferDialog() {
        this.transferFromRoomId = null;
        this.showTransferDialog = false;
    }

    // Reservation Dialog
    openReservationDialog(roomId: string) {
        this.reservationRoomId = roomId;
        this.showReservationDialog = true;
    }

    closeReservationDialog() {
        this.reservationRoomId = null;
        this.showReservationDialog = false;
    }
}

export const roomManagementStore = new RoomManagementStore();
export default roomManagementStore;
