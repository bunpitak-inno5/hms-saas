import { PageOptionsDto } from '../common/page-options.dto';
import { IsOptional, IsString, IsDateString } from 'class-validator';

export class RoomTransferPageOptionsDto extends PageOptionsDto {
    @IsString()
    @IsOptional()
    search?: string;

    @IsString()
    @IsOptional()
    status?: string;

    @IsDateString()
    @IsOptional()
    startDate?: string;

    @IsDateString()
    @IsOptional()
    endDate?: string;
}
