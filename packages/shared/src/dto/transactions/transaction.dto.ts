import { TransactionType, TransactionCategory } from '../../enums/transaction.enum';
import { TransactionItemDto } from './transaction-item.dto';

export interface TransactionDto {
    id: string;
    hotelId: string;
    type: TransactionType;
    category: TransactionCategory;
    amount: number;
    transactionDate: Date;
    paymentMethod?: string;
    referenceId?: string;
    referenceType?: string;
    relatedRoomId?: string;
    vendorId?: string;
    notes?: string;
    createdById?: string;
    checkInDate?: Date;
    checkOutDate?: Date;
    createdAt: Date;
    updatedAt: Date;

    relatedRoom?: {
        id: string;
        number: string;
    };

    vendor?: {
        id: string;
        name: string;
    };

    createdBy?: {
        id: string;
        name: string;
    };

    items?: TransactionItemDto[];
}

export interface TransactionSummaryDto {
    income: number;
    expense: number;
    profit: number;
    transactionCount: number;
}
