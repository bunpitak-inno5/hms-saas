export interface CreateAmenityMasterDto {
    hotelId: string;
    code?: string; // Optional - will be auto-generated if not provided
    name: string;
    description?: string;
}

export interface UpdateAmenityMasterDto {
    code?: string;
    name?: string;
    description?: string;
}

export interface AmenityMasterResponseDto {
    id: string;
    hotelId: string;
    code: string;
    name: string;
    description?: string;
    createdAt: Date;
    updatedAt: Date;
}
