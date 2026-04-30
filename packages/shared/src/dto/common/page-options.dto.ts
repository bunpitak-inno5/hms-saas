import { IsEnum, IsInt, IsOptional, Max, Min, IsString, IsBoolean } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export enum Order {
    ASC = 'ASC',
    DESC = 'DESC',
}

export class PageOptionsDto {
    @IsBoolean()
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    isAll: boolean = false;

    @IsEnum(Order)
    @IsOptional()
    readonly order?: Order = Order.DESC;

    @IsString()
    @IsOptional()
    readonly orderBy?: string = 'createdAt';

    @IsInt()
    @Min(1)
    @IsOptional()
    @Type(() => Number)
    readonly page?: number = 1;

    @IsInt()
    @Min(1)
    @Max(1000)
    @IsOptional()
    @Type(() => Number)
    readonly take?: number = 10;

    @IsString()
    @IsOptional()
    readonly q?: string;

    get skip(): number {
        return ((this.page || 1) - 1) * (this.take || 10);
    }



}
