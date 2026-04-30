export enum TransferStatus {
    PENDING = 'pending',
    APPROVED = 'approved',
    COMPLETED = 'completed',
    REJECTED = 'rejected',
}

export interface CreateRoomTransferDto {
    fromRoomId: string;
    toRoomId: string;
    guestName?: string;
    guestPhone?: string;
    reason?: string;
    createHousekeepingTask?: boolean;
}

export interface UpdateRoomTransferDto {
    status?: TransferStatus;
    reason?: string;
}

export interface RoomTransferResponseDto {
    id: string;
    fromRoomId: string;
    toRoomId: string;
    guestName?: string;
    guestPhone?: string;
    reason?: string;
    createHousekeepingTask?: boolean;
    status: TransferStatus;
    requestedByUserId: string;
    approvedByUserId?: string;
    createdAt: Date;
    updatedAt: Date;
    completedAt?: Date;

    // Relations
    fromRoom?: {
        id: string;
        roomNumber: string;
        floor: number;
        roomType?: {
            name: string;
        };
    };
    toRoom?: {
        id: string;
        roomNumber: string;
        floor: number;
        roomType?: {
            name: string;
        };
    };
    requestedBy?: {
        id: string;
        name: string;
    };
    approvedBy?: {
        id: string;
        name: string;
    };
}

export interface RoomTransferCriteriaDto {
    fromRoomId?: string;
    toRoomId?: string;
    status?: TransferStatus;
    guestName?: string;
}
