import { makeAutoObservable } from 'mobx';
import { roomsStore } from './roomsStore';
import type { RoomWithDetails } from './roomsStore';
import type { GridSize } from './roomManagementStore';
import type { UIRoomStatus } from '@/constants/FrontDesk/roomStatus';
import { RoomStatus, CleanStatus } from '@hms/shared';

/**
 * Dashboard Statistics
 */
export interface DashboardStats {
    // Today's activities
    todayCheckIns: number;
    todayCheckOuts: number;
    todayRevenue: number;

    // Room statistics
    totalRooms: number;
    availableRooms: number;
    occupiedRooms: number;
    maintenanceRooms: number;

    // Occupancy
    occupancyRate: number;

    // Revenue
    monthRevenue: number;
    expectedRevenue: number;
}

class DashboardStore {
    // UI State
    gridSize: GridSize = 'medium';
    statusFilter: UIRoomStatus | 'all' = 'all';
    roomTypeFilter: string | 'all' = 'all';
    searchQuery = '';

    // Statistics Data
    todayCheckIns = 0;
    todayCheckOuts = 0;
    todayRevenue = 0;

    // Dialog States
    showMaintenanceDialog = false;
    maintenanceRoomId: string | null = null;
    showTransferDialog = false;
    transferFromRoomId: string | null = null;
    showReservationDialog = false;
    reservationRoomId: string | null = null;

    // Room Detail Modal State
    showRoomDetail = false;
    selectedRoom: RoomWithDetails | null = null;

    constructor() {
        makeAutoObservable(this);
    }

    // ============================================
    // Setters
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

    setStats(stats: { checkIns: number; checkOuts: number; revenue: number; }) {
        this.todayCheckIns = stats.checkIns;
        this.todayCheckOuts = stats.checkOuts;
        this.todayRevenue = stats.revenue;
    }

    setSelectedRoom(room: RoomWithDetails | null) {
        this.selectedRoom = room;
    }

    setShowRoomDetail(show: boolean) {
        this.showRoomDetail = show;
    }

    // ============================================
    // Dialog Actions
    // ============================================

    openMaintenanceDialog(roomId: string) {
        this.maintenanceRoomId = roomId;
        this.showMaintenanceDialog = true;
    }

    closeMaintenanceDialog() {
        this.maintenanceRoomId = null;
        this.showMaintenanceDialog = false;
    }

    openTransferDialog(roomId: string) {
        this.transferFromRoomId = roomId;
        this.showTransferDialog = true;
    }

    closeTransferDialog() {
        this.transferFromRoomId = null;
        this.showTransferDialog = false;
    }

    openReservationDialog(roomId: string) {
        this.reservationRoomId = roomId;
        this.showReservationDialog = true;
    }

    closeReservationDialog() {
        this.reservationRoomId = null;
        this.showReservationDialog = false;
    }

    clearFilters() {
        this.statusFilter = 'all';
        this.roomTypeFilter = 'all';
        this.searchQuery = '';
    }

    // ============================================
    // Computed
    // ============================================

    /**
     * Get filtered rooms based on search and status
     */
    get filteredRooms(): RoomWithDetails[] {
        let filtered = roomsStore.rooms;

        // Apply search filter
        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(
                (room) =>
                    room.number.toLowerCase().includes(query) ||
                    room.roomType?.name?.toLowerCase().includes(query) ||
                    room.roomType?.nameEn?.toLowerCase().includes(query)
            );
        }

        // Apply status filter
        if (this.statusFilter !== 'all') {
            filtered = filtered.filter((room) => {
                const uiStatus = this.getRoomUIStatus(room);
                return uiStatus === this.statusFilter;
            });
        }

        // Apply room type filter
        if (this.roomTypeFilter !== 'all') {
            filtered = filtered.filter(room => room.roomTypeId === this.roomTypeFilter);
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

    /**
     * Get dashboard statistics
     */
    get stats(): DashboardStats {
        const rooms = roomsStore.rooms;
        const totalRooms = rooms.length;

        const availableRooms = rooms.filter((r) => this.getRoomUIStatus(r) === 'vacant').length;
        const occupiedRooms = rooms.filter((r) => this.getRoomUIStatus(r) === 'occupied').length;
        const maintenanceRooms = rooms.filter((r) => this.getRoomUIStatus(r) === 'maintenance').length;

        const occupancyRate = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;

        // Note: monthRevenue and expectedRevenue should be fetched from API if needed
        const monthRevenue = 0;
        const expectedRevenue = 0;

        return {
            todayCheckIns: this.todayCheckIns,
            todayCheckOuts: this.todayCheckOuts,
            todayRevenue: this.todayRevenue,
            totalRooms,
            availableRooms,
            occupiedRooms,
            maintenanceRooms,
            occupancyRate,
            monthRevenue,
            expectedRevenue,
        };
    }

    /**
     * Get room statistics (for status cards)
     */
    get roomStats() {
        const rooms = roomsStore.rooms;
        const total = rooms.length;

        const vacant = rooms.filter((r) => this.getRoomUIStatus(r) === 'vacant').length;
        const occupied = rooms.filter((r) => this.getRoomUIStatus(r) === 'occupied').length;
        const pending_cleaning = rooms.filter((r) => this.getRoomUIStatus(r) === 'pending_cleaning').length;
        const cleaning = rooms.filter((r) => this.getRoomUIStatus(r) === 'cleaning').length;
        const maintenance = rooms.filter((r) => this.getRoomUIStatus(r) === 'maintenance').length;

        const occupancyRate = total > 0 ? (occupied / total) * 100 : 0;

        return {
            total,
            vacant,
            occupied,
            pending_cleaning,
            cleaning,
            maintenance,
            occupancyRate,
        };
    }

    /**
     * Helper: Get room UI status
     */
    private getRoomUIStatus(room: RoomWithDetails): UIRoomStatus {
        if (room.status === RoomStatus.MAINTENANCE) {
            return 'maintenance';
        }

        if (room.status === RoomStatus.OCCUPIED) {
            return 'occupied';
        }

        if (room.status === RoomStatus.AVAILABLE) {
            if (room.cleanStatus === CleanStatus.DIRTY) {
                return 'pending_cleaning';
            } else if (room.cleanStatus === CleanStatus.CLEANING) {
                return 'cleaning';
            } else if (room.cleanStatus === CleanStatus.CLEAN || room.cleanStatus === CleanStatus.INSPECTED) {
                return 'vacant';
            }
        }

        return 'vacant';
    }
}

export const dashboardStore = new DashboardStore();
