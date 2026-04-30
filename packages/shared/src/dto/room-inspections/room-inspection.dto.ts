export interface DamageItemDto {
    itemId: string;
    itemName: string;
    description: string;
    quantity: number;
    repairCost: number;
    photos?: string[];
}

export interface MinibarItemDto {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    total: number;
}

export interface CreateRoomInspectionDto {
    roomId: string;
}

export interface CompleteRoomInspectionDto {
    inspectedByUserId: string;
    status: 'passed' | 'failed';
    damageItems: DamageItemDto[];
    minibarItems: MinibarItemDto[];
    notes?: string;
}

export interface RoomInspectionResponseDto {
    id: string;
    hotelId: string;
    roomId: string;
    inspectedByUserId?: string;
    inspectionTime: Date;
    status: 'passed' | 'failed' | 'pending';
    notes?: string;
    damageItems: DamageItemDto[];
    minibarItems: MinibarItemDto[];
    createdAt: Date;
    updatedAt: Date;
}