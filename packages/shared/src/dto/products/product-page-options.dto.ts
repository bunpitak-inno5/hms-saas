import { PageOptionsDto } from '../common/page-options.dto';
import { IsOptional, IsString, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';

export class ProductPageOptionsDto extends PageOptionsDto {
    @IsOptional()
    @IsString()
    code?: string;

    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    type?: string;

    @IsOptional()
    @IsBoolean()
    @Transform(({ value }) => value === 'true' || value === true)
    isStockItem?: boolean;

    @IsOptional()
    @IsString()
    hotelId?: string;

    @IsOptional()
    @IsString()
    excludeType?: string;
}
