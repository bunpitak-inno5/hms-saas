import { IsNumber, IsOptional, IsString, IsUUID, Min, IsEnum } from 'class-validator';
import { TransactionCategory } from '../../enums/transaction.enum';

export class CreateTransactionItemDto {
    @IsUUID()
    @IsOptional()
    productId?: string;

    @IsString()
    name!: string;

    @IsNumber()
    @Min(1)
    quantity!: number;

    @IsNumber()
    @Min(0)
    unitPrice!: number;

    @IsString()
    @IsOptional()
    sku?: string;

    @IsEnum(TransactionCategory)
    @IsOptional()
    category?: TransactionCategory;
}

export interface TransactionItemDto {
    id: string;
    transactionId: string;
    productId?: string;
    name: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    sku?: string;
    category?: TransactionCategory;
    createdAt: Date;
    updatedAt: Date;

    product?: {
        id: string;
        name: string;
        code: string;
    };
}
