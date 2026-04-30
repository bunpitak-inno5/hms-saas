import { IsOptional, IsDateString } from 'class-validator';
import { PageOptionsDto } from '../common/page-options.dto';

export class StayHistoryPageOptionsDto extends PageOptionsDto {
    @IsOptional()
    @IsDateString()
    readonly startDate?: string;

    @IsOptional()
    @IsDateString()
    readonly endDate?: string;
}
