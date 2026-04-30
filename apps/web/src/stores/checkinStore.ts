import { makeAutoObservable } from 'mobx';
import type { Reservation } from './reservationsStore';
import type { RoomWithDetails } from './roomsStore';
import { applyHotelCheckinTime, applyHotelCheckoutTime } from '@/utils/hotelTimeHelper';
import { CheckinResponseDto, CreateCheckinDto, BillingType, PaymentMethod, LprRecognizeResponseDto } from '@hms/shared';

/**
 * CheckinStore - Pure state management for checkin
 * Uses DTOs from @hms/shared instead of custom interfaces
 */
class CheckinStore {
    // Form data - ใช้ DTO จาก @hms/shared
    formData: Partial<CreateCheckinDto> = {
        numberOfGuests: 1,
        billingType: BillingType.DAILY,
        paymentMethod: PaymentMethod.CASH,
        checkinTime: new Date(),
        checkoutTime: (() => {
            const date = new Date(Date.now() + 86400000); // +1 day
            applyHotelCheckoutTime(date);
            return date;
        })(),
        roomPrice: 0,
        reservationPrice: 0,
    };

    // Check-in mode
    checkinMode: 'walk-in' | 'reservation' = 'walk-in';

    // Selected reservation (if checking in from reservation)
    selectedReservation: Reservation | null = null;

    // Available rooms for check-in
    availableRooms: RoomWithDetails[] = [];

    // Confirmed reservations for today
    todayReservations: Reservation[] = [];

    // Upcoming reservations (within check-in window)
    upcomingReservations: Reservation[] = [];

    // Reserved room IDs (for UI display)
    reservedRoomIds: Set<string> = new Set();

    // LPR State (Phase 2 - placeholder)
    lprEnabled: boolean = false;
    lprCapturing: boolean = false;
    lprResult: string | null = null;

    // UI State
    isSubmitting: boolean = false;
    showSuccessDialog: boolean = false;

    checkinId: string | null = null;
    guestId: string | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // ============================================
    // Computed
    // ============================================

    get isValid(): boolean {
        const hasRequiredFields = (
            !!this.formData.roomId &&
            !!this.formData.checkinTime &&
            (this.formData.numberOfGuests ?? 0) > 0
        );

        // สำหรับชั่วคราม: checkoutTime ถูกคำนวณอัตโนมัติ
        if (this.formData.billingType === 'hourly' || this.formData.billingType === 'temporary') {
            return hasRequiredFields;
        }

        // สำหรับค้างคืน: ต้องมี checkoutTime
        return hasRequiredFields && !!this.formData.checkoutTime;
    }

    get nights(): number {
        if (!this.formData.checkinTime || !this.formData.checkoutTime) {
            return 0;
        }
        const diff = new Date(this.formData.checkoutTime).getTime() - new Date(this.formData.checkinTime).getTime();
        return Math.ceil(diff / (1000 * 60 * 60 * 24));
    }

    // ============================================
    // Actions
    // ============================================

    setCheckinMode(mode: 'walk-in' | 'reservation') {
        this.checkinMode = mode;
        // Reset form when changing mode
        if (mode === 'walk-in') {
            this.selectedReservation = null;
            this.reset();
        }
    }

    setFormData(data: Partial<CreateCheckinDto>) {
        this.formData = { ...this.formData, ...data };
    }

    setSelectedReservation(reservation: Reservation | null) {
        this.selectedReservation = reservation;

        if (reservation && reservation.room && reservation.guest) {
            // Auto-fill form from reservation
            this.formData = {
                reservationId: reservation.id,
                roomId: reservation.room.id,
                guestName: reservation.guest.name,
                guestPhone: reservation.guest.phone,
                guestEmail: reservation.guest.email,
                citizenId: reservation.guest.citizenId,
                numberOfGuests: reservation.numberOfGuests,
                licensePlate: reservation.licensePlate,
                checkinTime: reservation.checkinTime instanceof Date ? reservation.checkinTime : new Date(reservation.checkinTime),
                checkoutTime: reservation.checkoutTime instanceof Date ? reservation.checkoutTime : new Date(reservation.checkoutTime),
                depositAmount: Number(reservation.depositAmount) || 0,
                specialRequests: reservation.specialRequests,
                internalNotes: reservation.internalNotes,
                roomPrice: 0,
                paymentMethod: reservation.paymentMethod || PaymentMethod.CASH,
                reservationPrice: Number(reservation.roomPrice) || 0,
                companyName: reservation.guest.companyName,
                taxId: reservation.guest.taxId,
                address: reservation.guest.address,
                subDistrict: reservation.guest.subDistrict,
                district: reservation.guest.district,
                province: reservation.guest.province,
                zipCode: reservation.guest.zipCode,
                isTaxInvoiceRequired: reservation.guest.isTaxInvoiceRequired,
                billingType: reservation.billingType,
            };
        }
    }

    setAvailableRooms(rooms: RoomWithDetails[]) {
        this.availableRooms = rooms;
    }

    setTodayReservations(reservations: Reservation[]) {
        this.todayReservations = reservations;
    }

    setUpcomingReservations(reservations: Reservation[]) {
        this.upcomingReservations = reservations;
    }

    setReservedRoomIds(roomIds: Set<string>) {
        this.reservedRoomIds = roomIds;
    }

    setLprCapturing(active: boolean) {
        this.lprCapturing = active;
    }

    applyLprRecognition(result: LprRecognizeResponseDto) {
        const text = result.plateText || result.plateNumber || null;
        this.lprResult = text;
        if (text) {
            this.formData.licensePlate = text;
        }
    }

    clearLprResult() {
        this.lprResult = null;
    }

    setLicensePlate(plate: string) {
        this.formData.licensePlate = plate;
        this.lprResult = null;
    }

    /**
     * Set checkin data from API response (for edit mode)
     */
    setCheckinData(checkinData: CheckinResponseDto) {
        this.formData = {
            roomId: checkinData.roomId,
            checkinTime: new Date(checkinData.checkinTime),
            checkoutTime: new Date(checkinData.checkoutTime),
            numberOfGuests: checkinData.numberOfGuests,
            billingType: checkinData.billingType,
            licensePlate: checkinData.licensePlate || undefined,
            depositAmount: checkinData.depositAmount || 0,
            specialRequests: checkinData.specialRequests,
            paymentMethod: checkinData.paymentMethod || PaymentMethod.CARD,
            roomPrice: checkinData.roomPrice,
            reservationPrice: checkinData.reservationPrice,
            guestEmail: checkinData.guest.email,
            guestName: checkinData.guest.name,
            guestPhone: checkinData.guest.phone,
            citizenId: checkinData.guest.citizenId,
            companyName: checkinData.guest.companyName,
            taxId: checkinData.guest.taxId,
            address: checkinData.guest.address,
            subDistrict: checkinData.guest.subDistrict,
            district: checkinData.guest.district,
            province: checkinData.guest.province,
            zipCode: checkinData.guest.zipCode,
            isTaxInvoiceRequired: checkinData.guest.isTaxInvoiceRequired,
            reservationId: checkinData.reservationId,
            guestId: checkinData.guestId,
        };
        this.checkinId = checkinData.id;
        this.guestId = checkinData.guestId;
    }

    setSubmitting(submitting: boolean) {
        this.isSubmitting = submitting;
    }

    setShowSuccessDialog(show: boolean) {
        this.showSuccessDialog = show;
    }

    reset() {
        const checkinTime = new Date();
        applyHotelCheckinTime(checkinTime);
        const checkoutTime = new Date(Date.now() + 86400000);
        applyHotelCheckoutTime(checkoutTime);

        this.formData = {
            numberOfGuests: 1,
            billingType: BillingType.DAILY,
            checkinTime,
            checkoutTime,
            paymentMethod: PaymentMethod.CASH,
        };
        this.selectedReservation = null;
        this.lprResult = null;
        this.showSuccessDialog = false;
        this.checkinMode = 'walk-in';
    }

    resetWithReservation() {
        const checkinTime = new Date();
        applyHotelCheckinTime(checkinTime);
        const checkoutTime = new Date(Date.now() + 86400000);
        applyHotelCheckoutTime(checkoutTime);

        this.checkinMode = 'reservation';
        this.formData = {
            numberOfGuests: 1,
            billingType: BillingType.DAILY,
            checkinTime,
            checkoutTime,
            paymentMethod: PaymentMethod.CASH,
        };
    }

    closeSuccessDialog() {
        this.showSuccessDialog = false;
        this.reset();
    }
}

export const checkinStore = new CheckinStore();
export default checkinStore;
