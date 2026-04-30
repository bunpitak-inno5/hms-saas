import { PageOptionsDto } from '../common/page-options.dto';
import { IsOptional, IsString } from 'class-validator';

export class AmenityMasterPageOptionsDto extends PageOptionsDto {
    @IsOptional()
    @IsString()
    code?: string;

    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    hotelId?: string;
}
