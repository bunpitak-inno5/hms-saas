import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { StockMovementReason, StockMovementType } from '../../enums/stock-movement.enum';

export class AdjustStockDto {
    @IsUUID()
    @IsNotEmpty()
    productId!: string;

    @IsEnum(StockMovementType)
    @IsNotEmpty()
    type!: StockMovementType;

    @IsEnum(StockMovementReason)
    @IsNotEmpty()
    reason!: StockMovementReason;

    @IsInt()
    @Min(1)
    @IsNotEmpty()
    quantity!: number;

    @IsString()
    @IsOptional()
    notes?: string;
}
