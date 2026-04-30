import { BillingType, PaymentMethod, ReservationStatus } from '../../enums';
import type { GuestResponseDto } from '../guests/guest.dto';
import type { RoomResponseDto } from '../rooms/room.dto';

export interface CreateReservationDto {
    hotelId: string;
    guestId: string;
    roomId: string;
    arrivalDate: Date | string; 
    departureDate: Date | string;
    billingType: BillingType;
    checkinTime: Date | string;
    checkoutTime: Date | string; 
    hours?: number; 
    status?: ReservationStatus; 
    licensePlate?: string;
    note?: string;
    depositAmount?: number;
    paymentMethod?: PaymentMethod;
    roomPrice?: number;
    numberOfGuests?: number;
    specialRequests?: string;
}

export interface UpdateReservationDto {
    guestId?: string;
    roomId?: string;
    arrivalDate?: Date | string;
    departureDate?: Date | string;
    billingType?: BillingType;
    checkinTime?: Date | string;
    checkoutTime?: Date | string;
    hours?: number;
    status?: ReservationStatus;
    licensePlate?: string;
    note?: string;
    depositAmount?: number;
    paymentMethod?: PaymentMethod;
    roomPrice?: number;
    numberOfGuests?: number;
    specialRequests?: string;
}

export interface ReservationResponseDto {
    id: string;
    bookingNumber: string;
    hotelId: string;
    guestId: string;
    roomId: string;
    arrivalDate: Date;
    departureDate: Date;
    billingType: BillingType;
    checkinTime: Date;
    checkoutTime: Date;
    hours?: number;
    status: ReservationStatus;
    licensePlate?: string;
    note?: string;
    depositAmount: number;
    createdAt: Date;
    updatedAt: Date;
    // Use existing DTOs directly
    guest?: GuestResponseDto;
    room?: RoomResponseDto;
    paymentMethod?: PaymentMethod;
    roomPrice?: number;
    numberOfGuests?: number;
    specialRequests?: string;
}