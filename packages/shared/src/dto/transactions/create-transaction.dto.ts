import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, ValidateNested, IsArray, Min, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';
import { TransactionType, TransactionCategory } from '../../enums/transaction.enum';
import { CreateTransactionItemDto } from './transaction-item.dto';

export class CreateTransactionDto {
    @IsEnum(TransactionType)
    type!: TransactionType;

    @IsEnum(TransactionCategory)
    category!: TransactionCategory;

    @IsNumber()
    @Min(0)
    amount!: number;

    @IsDateString()
    @IsOptional()
    transactionDate?: string;

    @IsString()
    @IsOptional()
    paymentMethod?: string;

    @IsUUID()
    @IsOptional()
    relatedRoomId?: string;

    @IsUUID()
    @IsOptional()
    vendorId?: string;

    @IsString()
    @IsOptional()
    notes?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateTransactionItemDto)
    @IsOptional()
    items?: CreateTransactionItemDto[];
}

export interface CreateTransactionParams extends Omit<CreateTransactionDto, 'transactionDate'> {
    transactionDate?: Date | string;
    createdById?: string;
    referenceId?: string;
    referenceType?: string;
    billingId?: string;
    createdAt?: Date;
}

export class StockPurchaseItemDto {
    @IsUUID()
    productId!: string;

    @IsNumber()
    @Min(1)
    quantity!: number;

    @IsNumber()
    @Min(0)
    unitCost!: number;
}

export class CreateStockPurchaseDto {
    @IsUUID()
    @IsOptional()
    vendorId?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => StockPurchaseItemDto)
    items!: StockPurchaseItemDto[];

    @IsString()
    @IsOptional()
    paymentMethod?: string;

    @IsDateString()
    @IsOptional()
    transactionDate?: string;

    @IsString()
    @IsOptional()
    notes?: string;
}
