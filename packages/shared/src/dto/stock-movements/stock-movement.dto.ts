import { StockMovementReason, StockMovementType } from '../../enums/stock-movement.enum';
import { ProductResponseDto } from '../products/product.dto';

export class StockMovementDto {
    id!: string;
    hotelId!: string;
    productId!: string;
    type!: StockMovementType;
    reason!: StockMovementReason;
    quantity!: number;
    balanceBefore!: number;
    balanceAfter!: number;
    referenceId?: string;
    referenceType?: string;
    notes?: string;
    unitCost?: number;
    createdById!: string;
    createdAt!: Date;
    updatedAt!: Date;

    createdBy?: {
        id: string;
        name: string;
    };

    product?: ProductResponseDto;
}
