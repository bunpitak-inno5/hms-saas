import { GuestResponseDto, UpdateGuestDto } from "../guests/guest.dto";
import { BillingType, PaymentMethod } from "../../enums";

export interface CreateCheckinDto {
    hotelId?: string;
    reservationId: string;
    guestId: string;
    roomId: string;
    depositAmount?: number;
    billingType?: BillingType;
    checkinTime: Date;
    checkoutTime: Date;
    registeredByUserId: string;
    licensePlate?: string;
    guestName?: string;
    guestPhone?: string;
    guestEmail?: string;
    guestIdCard?: string;
    guestNationality?: string;
    companyName?: string;
    taxId?: string;
    address?: string;
    subDistrict?: string;
    district?: string;
    province?: string;
    zipCode?: string;
    isTaxInvoiceRequired?: boolean;
    numberOfGuests: number;
    specialRequests?: string;
    internalNotes?: string;
    citizenId?: string;
    createdAt?: Date;
    paymentMethod?: PaymentMethod;
    roomPrice?: number;
    reservationPrice?: number;

}

export interface UpdateCheckinDto {
    reservationId?: string;
    guestId?: string;
    roomId?: string;
    depositAmount?: number;
    billingType?: BillingType;
    checkoutTime?: Date;
    checkinTime?: Date;
    registeredByUserId?: string;
    licensePlate?: string;
    roomPrice?: number;
    paymentMethod?: PaymentMethod;
    reservationPrice?: number;
    specialRequests?: string;
    numberOfGuests?: number;
    guest?: UpdateGuestDto;
    isTaxInvoiceRequired?: boolean;
}

export interface CheckinResponseDto {
    id: string;
    hotelId?: string;
    reservationId: string;
    guestId: string;
    roomId: string;
    depositAmount?: number;
    billingType: BillingType;
    checkinTime: Date;
    checkoutTime: Date;
    registeredByUserId: string;
    licensePlate?: string;
    createdAt: Date;
    updatedAt: Date;
    roomPrice?: number;
    paymentMethod?: PaymentMethod;
    reservationPrice?: number;
    numberOfGuests: number;
    guest: GuestResponseDto;
    specialRequests?: string;
}