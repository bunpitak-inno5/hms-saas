export enum ExtraChargeCategory {
    OTHER = 'other',
    DAMAGE = 'damage',
    MINIBAR = 'minibar',
}

export interface CreateExtraChargeDto {
    roomId: string;
    category: ExtraChargeCategory;
    description: string;
    amount: number;
    notes?: string;
}

export interface UpdateExtraChargeDto {
    category?: ExtraChargeCategory;
    description?: string;
    amount?: number;
    notes?: string;
}

export interface ExtraChargeDto {
    id: string;
    roomId: string;
    category: ExtraChargeCategory;
    description: string;
    amount: number;
    notes?: string;
    createdBy: {
        id: string;
        name: string;
        role: string;
    };
    createdAt: string;
    updatedAt: string;
}
