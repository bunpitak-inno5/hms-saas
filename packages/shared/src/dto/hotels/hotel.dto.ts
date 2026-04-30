export interface CreateHotelDto {
    code: string;
    name: string;
    address: string;
    timezone: string;
    defaultCurrency?: string;
    status?: 'active' | 'inactive';
    checkinTime?: string;
    checkoutTime?: string;
    hourlyRoundingMinutes?: number;
    temporaryStay?: number;
    roomManagementRefreshInterval?: number;
    checkoutCountdownMinutes?: number;
}

export interface UpdateHotelDto {
    code?: string;
    name?: string;
    address?: string;
    timezone?: string;
    defaultCurrency?: string;
    status?: 'active' | 'inactive';
    checkinTime?: string;
    checkoutTime?: string;
    hourlyRoundingMinutes?: number;
    temporaryStay?: number;
    roomManagementRefreshInterval?: number;
    checkoutCountdownMinutes?: number;
}

export interface HotelResponseDto {
    id: string;
    code: string;
    name: string;
    address: string;
    timezone: string;
    defaultCurrency: string;
    status: 'active' | 'inactive';
    createdAt: Date;
    updatedAt: Date;
    checkinTime: string;
    checkoutTime: string;
    hourlyRoundingMinutes: number;
    temporaryStay: number;
    roomManagementRefreshInterval: number;
    checkoutCountdownMinutes: number;
}