import { IsString, IsOptional, IsEmail } from 'class-validator';

export class UpdateVendorDto {
    @IsString()
    @IsOptional()
    name?: string;

    @IsString()
    @IsOptional()
    contactName?: string;

    @IsString()
    @IsOptional()
    phone?: string;

    @IsEmail()
    @IsOptional()
    email?: string;

    @IsString()
    @IsOptional()
    address?: string;

    @IsString()
    @IsOptional()
    taxId?: string;

    @IsString()
    @IsOptional()
    notes?: string;
}
