export interface CreateDamageItemMasterDto {
    hotelId: string;
    code?: string; // Optional - will be auto-generated if not provided
    name: string;
    defaultChargePrice: number;
    productId?: string; // Optional - link to inventory product
}

export interface UpdateDamageItemMasterDto {
    code?: string;
    name?: string;
    defaultChargePrice?: number;
    productId?: string;
}

export interface DamageItemMasterResponseDto {
    id: string;
    hotelId: string;
    code: string;
    name: string;
    defaultChargePrice: number;
    productId?: string;
    createdAt: Date;
    updatedAt: Date;
}