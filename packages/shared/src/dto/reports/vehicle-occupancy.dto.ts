import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { PageOptionsDto } from '../common/page-options.dto';

export enum VehicleOccupancyStatusFilter {
    ALL = 'all',
    INSIDE = 'inside',
    EXITED = 'exited',
}

export class VehicleOccupancyPageOptionsDto extends PageOptionsDto {
    @IsOptional()
    @IsDateString()
    readonly startDate?: string;

    @IsOptional()
    @IsDateString()
    readonly endDate?: string;

    @IsOptional()
    @IsEnum(VehicleOccupancyStatusFilter)
    readonly status?: VehicleOccupancyStatusFilter = VehicleOccupancyStatusFilter.ALL;
}

export type VehicleOccupancyRowDto = {
    id: string; // for ServerTable row key (same as checkinId)
    checkinId: string;
    licensePlate: string | null;
    roomId: string | null;
    roomNumber: string | null;
    guestId: string | null;
    guestName: string | null;
    guestPhone: string | null;
    checkinTime: string; // ISO
    checkoutTime: string | null; // ISO
    status: 'inside' | 'exited';
};

