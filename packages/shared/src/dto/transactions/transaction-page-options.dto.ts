import { IsEnum, IsOptional, IsUUID, IsDateString } from 'class-validator';
import { PageOptionsDto } from '../common/page-options.dto';
import { TransactionType, TransactionCategory } from '../../enums/transaction.enum';

export class TransactionPageOptionsDto extends PageOptionsDto {
    @IsDateString()
    @IsOptional()
    startDate?: string;

    @IsDateString()
    @IsOptional()
    endDate?: string;

    @IsEnum(TransactionType)
    @IsOptional()
    type?: TransactionType;

    @IsEnum(TransactionCategory)
    @IsOptional()
    category?: TransactionCategory;

    @IsUUID()
    @IsOptional()
    roomId?: string;
}
