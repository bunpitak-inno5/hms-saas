import { CheckinResponseDto } from "../checkins/checkin.dto";

export interface CheckoutChargeDto {
    type: 'room' | 'minibar' | 'damage' | 'service' | 'extra' | 'extra-guest';
    description: string;
    quantity: number;
    unitPrice: number;
    productId?: string;
}

export interface CreateCheckoutDto {
    roomId: string;
    roomNumber: string;
    guestName: string;
    guestPhone?: string;
    checkInDate: Date;
    checkOutDate: Date;
    billingType?: 'daily' | 'hourly';
    charges: CheckoutChargeDto[];
    guestId?: string;
}

export interface UpdateChargesDto {
    charges: CheckoutChargeDto[];
}

export interface UpdateBillingInfoDto {
    guestName?: string;
    guestPhone?: string;
    guestCitizenId?: string;
    companyName?: string;
    taxId?: string;
    address?: string;
    subDistrict?: string;
    district?: string;
    province?: string;
    zipCode?: string;
    isTaxInvoiceRequired?: boolean;
}

export interface ProcessPaymentDto {
    amount: number;
    method: 'cash' | 'card' | 'transfer';
    note?: string;
    receivedAmount?: number;
    changeAmount?: number;
}

export interface CheckoutResponseDto {
    id: string;
    hotelId: string;
    roomId: string;
    roomNumber: string;
    guestName: string;
    guestPhone?: string;
    checkinId?: string;
    depositAmount: number;
    discount: number;
    checkInDate: Date;
    checkOutDate: Date;
    charges: Array<{
        id: string;
        type: string;
        description: string;
        quantity: number;
        unitPrice: number;
        amount: number;
        productId?: string;
    }>;
    totalAmount: number;
    paidAmount: number;
    paymentStatus: 'pending' | 'partial' | 'paid';
    paymentMethod?: string;
    paymentNote?: string;
    status: 'active' | 'completed' | 'cancelled';
    createdAt: Date;
    updatedAt: Date;
    checkin?: CheckinResponseDto;
}
