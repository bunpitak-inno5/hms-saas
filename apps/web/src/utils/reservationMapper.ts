import type { ReservationResponseDto, GuestResponseDto } from '@hms/shared';
import { ReservationStatus, RoomStatus, CleanStatus } from '@hms/shared';
import type { Reservation } from '@/stores/reservationsStore';

/**
 * Map ReservationResponseDto from API to frontend Reservation model
 * Handles:
 * - ISO string dates → Date objects
 * - Computed fields (nights, depositPaid, bookingDate)
 * - Fallback values for missing data
 */
export function mapReservationDtoToModel(dto: ReservationResponseDto): Reservation {
    // Guest: use from DTO or create fallback
    const guest: GuestResponseDto = dto.guest || {
        id: dto.guestId,
        name: 'Guest',
        phone: '',
        hotelId: '',
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    // Room: use from DTO directly (already correct type after our refactoring)
    const room: Reservation['room'] = dto.room || {
        id: dto.roomId,
        hotelId: '',
        number: 'N/A',
        roomTypeId: '',
        floor: 0,
        status: RoomStatus.AVAILABLE,
        cleanStatus: CleanStatus.CLEAN,
        isReady: false,
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    // Calculate nights
    const nights = Math.ceil(
        (new Date(dto.departureDate).getTime() - new Date(dto.arrivalDate).getTime()) / (1000 * 60 * 60 * 24)
    );

    return {
        id: dto.id,
        bookingNumber: dto.bookingNumber,
        hotelId: dto.hotelId,
        guestId: dto.guestId,
        roomId: dto.roomId,
        guest,
        numberOfGuests: dto.numberOfGuests || 1,
        room,
        arrivalDate: new Date(dto.arrivalDate),
        departureDate: new Date(dto.departureDate),
        nights,
        billingType: dto.billingType,
        checkinTime: new Date(dto.checkinTime || dto.arrivalDate),
        checkoutTime: new Date(dto.checkoutTime || dto.departureDate),
        hours: dto.hours,
        status: dto.status as ReservationStatus,
        note: dto.note,
        bookingDate: new Date(dto.createdAt),
        totalAmount: nights * (room?.roomType?.basePrice || 0),
        depositAmount: dto.depositAmount || 0,
        depositPaid: (dto.depositAmount || 0) > 0,
        roomPrice: dto.roomPrice,
        paymentMethod: dto.paymentMethod,
        licensePlate: dto.licensePlate,
        specialRequests: dto.specialRequests,
        createdAt: new Date(dto.createdAt),
        updatedAt: new Date(dto.updatedAt),
    };
}

/**
 * Map array of DTOs to array of models
 */
export function mapReservationDtosToModels(dtos: ReservationResponseDto[]): Reservation[] {
    return dtos.map(mapReservationDtoToModel);
}
