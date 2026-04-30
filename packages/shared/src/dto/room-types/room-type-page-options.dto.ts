import { IsOptional, IsString } from 'class-validator';
import { PageOptionsDto } from '../common/page-options.dto';

export class RoomTypePageOptionsDto extends PageOptionsDto {
    @IsString()
    @IsOptional()
    readonly code?: string;

    @IsString()
    @IsOptional()
    readonly name?: string;
}
