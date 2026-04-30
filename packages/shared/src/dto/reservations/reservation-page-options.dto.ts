import { PageOptionsDto } from '../common/page-options.dto';
import { IsOptional, IsString, IsDateString } from 'class-validator';

export class ReservationPageOptionsDto extends PageOptionsDto {
    @IsOptional()
    @IsString()
    search?: string;

    @IsOptional()
    @IsString()
    status?: string;

    @IsOptional()
    @IsDateString()
    startDate?: string;

    @IsOptional()
    @IsDateString()
    endDate?: string;
}
