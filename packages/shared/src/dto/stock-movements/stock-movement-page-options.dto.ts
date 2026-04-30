import { PageOptionsDto } from '../common/page-options.dto';
import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { StockMovementType, StockMovementReason } from '../../enums/stock-movement.enum';

export class StockMovementPageOptionsDto extends PageOptionsDto {
    @IsOptional()
    @IsString()
    productId?: string;

    @IsOptional()
    @IsEnum(StockMovementType)
    type?: StockMovementType;

    @IsOptional()
    @IsEnum(StockMovementReason)
    reason?: StockMovementReason;

    @IsOptional()
    @IsDateString()
    startDate?: string;

    @IsOptional()
    @IsDateString()
    endDate?: string;
}
