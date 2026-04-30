import { BillingType } from '../../enums/billingType.enum';

export interface BillingDetailDto {
    id: string;
    type: 'room' | 'minibar' | 'damage' | 'service' | 'extra';
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
}

export interface CreateBillingDto {
    hotelId: string;
    roomId: string;
    roomNumber: string;
    guestName: string;
    guestPhone?: string;
    checkInDate: Date;
    checkOutDate: Date;
    totalAmount: number;
    depositAmount?: number;  // เงินมัดจำ (ถ้ามี)
    paidAmount: number;
    receivedAmount?: number;
    changeAmount?: number;
    billingType?: BillingType;
    paymentStatus: 'pending' | 'paid' | 'partial';
    paymentMethod?: string;
    paymentNote?: string;
    receiptNumber?: string;
    details: Omit<BillingDetailDto, 'id'>[];
}

export interface UpdateBillingDto {
    totalAmount?: number;
    depositAmount?: number;  // เงินมัดจำ (ถ้ามี)
    paidAmount?: number;
    receivedAmount?: number;
    changeAmount?: number;
    billingType?: BillingType;
    paymentStatus?: 'pending' | 'paid' | 'partial';
    paymentMethod?: string;
    paymentNote?: string;
    receiptNumber?: string;
}

export interface BillingResponseDto {
    id: string;
    hotelId: string;
    roomId: string;
    roomNumber: string;
    discount: number;
    guestName: string;
    guestPhone?: string;
    guestCitizenId?: string;
    companyName?: string;
    taxId?: string;
    address?: string;
    subDistrict?: string;
    district?: string;
    province?: string;
    zipCode?: string;
    checkInDate: Date;
    checkOutDate: Date;
    totalAmount: number;
    depositAmount?: number;  // เงินมัดจำ (ถ้ามี)
    paidAmount: number;
    receivedAmount?: number;
    changeAmount?: number;
    billingType: BillingType;
    paymentStatus: 'pending' | 'paid' | 'partial';
    paymentMethod?: string;
    paymentNote?: string;
    receiptNumber?: string;
    billedAt: Date;
    isCancelled?: boolean;
    details: BillingDetailDto[];
    createdAt: Date;
    updatedAt: Date;
}
