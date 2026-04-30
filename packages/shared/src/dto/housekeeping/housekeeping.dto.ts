import { TaskStatus, HousekeepingTaskType } from '../../enums/task.enum';

export interface CreateHousekeepingDto {
    roomId?: string;
    task: string;
    assignedToUserId?: string | null;
    scheduledAt?: Date;
    status?: TaskStatus;
    notes?: string;
    previousRoomStatus?: string;
    source?: 'manual' | 'checkout' | 'transfer';
    createdAt?: Date;
}

export interface UpdateHousekeepingDto extends Partial<CreateHousekeepingDto> {
    completedAt?: Date;
    updatedAt?: Date;
}

export interface HousekeepingResponseDto {
    id: string;
    roomId: string;
    task: string;
    status: TaskStatus;
    assignedToUserId?: string | null;
    scheduledAt?: Date;
    completedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
    notes?: string;
    previousRoomStatus?: string;
    source?: 'manual' | 'checkout' | 'transfer';
}

export interface HousekeepingCriteriaResponseDto {
    data: HousekeepingResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface HousekeepingCriteriaDto {
    startDate?: string;
    endDate?: string;
    page: number;
    limit: number;
    status?: TaskStatus;
    type?: HousekeepingTaskType;
    assignedToUserId?: string;
    name?: string;
}