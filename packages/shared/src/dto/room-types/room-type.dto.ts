export interface CreateRoomTypeDto {
    hotelId: string;
    code: string;
    name: string;
    description?: string;
    basePrice: number;
    pricePerHour?: number;
    temporaryPrice?: number;
    promotionBasePrice?: number | null;
    promotionPricePerHour?: number | null;
    promotionTemporaryPrice?: number | null;
    guestPerRoom: number;
    pricePerExtraGuest?: number | null;
    amenities?: string[];
}

export interface UpdateRoomTypeDto {
    code?: string;
    name?: string;
    description?: string;
    basePrice?: number;
    pricePerHour?: number;
    temporaryPrice?: number;
    promotionBasePrice?: number | null;
    promotionPricePerHour?: number | null;
    promotionTemporaryPrice?: number | null;
    guestPerRoom?: number;
    pricePerExtraGuest?: number | null;
    amenities?: string[];
}

export interface RoomTypeResponseDto {
    id: string;
    hotelId: string;
    code: string;
    name: string;
    nameEn?: string;
    description?: string;
    capacity?: number;
    basePrice: number;
    pricePerHour: number;
    temporaryPrice: number;
    isActive?: boolean;
    promotionBasePrice?: number;
    promotionPricePerHour?: number;
    promotionTemporaryPrice?: number;
    guestPerRoom: number;
    pricePerExtraGuest?: number | null;
    amenities?: string[];
    createdAt: Date;
    updatedAt: Date;
}