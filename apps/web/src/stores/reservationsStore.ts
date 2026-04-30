import { makeAutoObservable, runInAction } from 'mobx';
import type { ReservationResponseDto } from '@hms/shared';
import { ReservationStatus } from '@hms/shared';

// Use DTO directly and add only frontend-specific fields
export type Reservation = ReservationResponseDto & {
    // Frontend-only computed/UI fields
    nights?: number;
    bookingDate?: Date;
    depositPaid?: boolean;
    totalAmount?: number;
    internalNotes?: string;
    cancelledAt?: Date;
    cancelReason?: string;
};

class ReservationsStore {
    reservations: Map<string, Reservation> = new Map();

    // UI State
    searchQuery: string = '';
    statusFilter: ReservationStatus | 'all' = 'all';
    startDate: Date | null = (() => {
        const date = new Date();
        date.setDate(1); // Set to first day of current month
        date.setHours(0, 0, 0, 0);
        return date;
    })();
    endDate: Date | null = (() => {
        const date = new Date();
        date.setMonth(date.getMonth() + 1); // Move to next month
        date.setDate(0); // Set to last day of current month
        date.setHours(23, 59, 59, 999);
        return date;
    })();

    // Selected reservation
    selectedReservation: Reservation | null = null;
    showDetailModal: boolean = false;

    // Form dialog
    showFormDialog: boolean = false;
    editingReservation: Reservation | null = null;
    preSelectedRoom: Reservation['room'] | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // ============================================
    // Computed
    // ============================================

    get filteredReservations(): Reservation[] {
        if (!this.reservations) {
            return [];
        }

        const all = Array.from(this.reservations.values());

        // Sort by arrival date (nearest first)
        all.sort((a, b) => a.arrivalDate.getTime() - b.arrivalDate.getTime());

        return all;
    }

    get stats() {
        const all = Array.from(this.reservations.values());
        return {
            total: all.length,
            pending: all.filter(r => r.status === ReservationStatus.PENDING).length,
            confirmed: all.filter(r => r.status === ReservationStatus.CONFIRMED).length,
            checkedIn: all.filter(r => r.status === ReservationStatus.CHECKED_IN).length,
            checkedOut: all.filter(r => r.status === ReservationStatus.CHECKED_OUT).length,
            cancelled: all.filter(r => r.status === ReservationStatus.CANCELLED).length,
            noShow: all.filter(r => r.status === ReservationStatus.NO_SHOW).length,
        };
    }

    // ============================================
    // Setters: Data Management (NO API CALLS)
    // ============================================

    setReservations(reservations: Reservation[]): void {
        runInAction(() => {
            this.reservations.clear();
            reservations.forEach(reservation => {
                this.reservations.set(reservation.id, reservation);
            });
        });
    }

    addReservation(reservation: Reservation): void {
        runInAction(() => {
            this.reservations.set(reservation.id, reservation);
        });
    }

    updateReservation(id: string, data: Partial<Reservation>): void {
        const reservation = this.reservations.get(id);
        if (!reservation) return;

        runInAction(() => {
            this.reservations.set(id, {
                ...reservation,
                ...data,
                updatedAt: new Date(),
            });
        });
    }

    deleteReservation(id: string): void {
        runInAction(() => {
            this.reservations.delete(id);
        });
    }

    // ============================================
    // Setters: UI State
    // ============================================

    setSearchQuery(query: string): void {
        this.searchQuery = query;
    }

    setStatusFilter(status: ReservationStatus | 'all'): void {
        this.statusFilter = status;
    }

    setStartDate(date: Date | null): void {
        if (date) {
            // Set to start of day
            const startOfDay = new Date(date);
            startOfDay.setHours(0, 0, 0, 0);
            this.startDate = startOfDay;
        } else {
            this.startDate = null;
        }
    }

    setEndDate(date: Date | null): void {
        if (date) {
            // Set to end of day
            const endOfDay = new Date(date);
            endOfDay.setHours(23, 59, 59, 999);
            this.endDate = endOfDay;
        } else {
            this.endDate = null;
        }
    }

    selectReservation(reservation: Reservation | null): void {
        this.selectedReservation = reservation;
        this.showDetailModal = !!reservation;
    }

    closeDetailModal(): void {
        this.showDetailModal = false;
        this.selectedReservation = null;
    }

    openFormDialog(reservation?: Reservation): void {
        this.showFormDialog = true;
        this.editingReservation = reservation || null;
    }

    closeFormDialog(): void {
        this.showFormDialog = false;
        this.editingReservation = null;
        this.preSelectedRoom = null; // Clear pre-selected room when closing dialog
    }

    setPreSelectedRoom(room: Reservation['room'] | null): void {
        this.preSelectedRoom = room;
    }

    reset(): void {
        this.reservations.clear();
        this.searchQuery = '';
        this.statusFilter = 'all';
        this.selectedReservation = null;
        this.showDetailModal = false;
        this.showFormDialog = false;
        this.editingReservation = null;
        this.preSelectedRoom = null;
    }
}

export const reservationsStore = new ReservationsStore();
