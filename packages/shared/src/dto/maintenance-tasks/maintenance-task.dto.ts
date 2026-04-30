import { MaintenanceTaskType, MaintenanceTaskPriority, MaintenanceTaskStatus } from '../../enums/maintenance-task.enum';

export interface CreateMaintenanceTaskDto {
    hotelId: string;
    roomId: string;
    damageReportId?: string;
    title: string;
    description?: string;
    taskType: MaintenanceTaskType;
    priority: MaintenanceTaskPriority;
    status?: MaintenanceTaskStatus;
    assignedToUserId?: string;
    isExternalContractor?: boolean;
    externalContractorName?: string;
    scheduledAt?: Date;
    estimatedCost?: number;
    previousRoomStatus?: string;
}

export interface UpdateMaintenanceTaskDto {
    title?: string;
    description?: string;
    taskType?: MaintenanceTaskType;
    priority?: MaintenanceTaskPriority;
    status?: MaintenanceTaskStatus;
    assignedToUserId?: string;
    isExternalContractor?: boolean;
    externalContractorName?: string;
    scheduledAt?: Date;
    completedAt?: Date;
    estimatedCost?: number;
    actualCost?: number;
    notes?: string;
    previousRoomStatus?: string;
}

export interface MaintenanceTaskResponseDto {
    id: string;
    hotelId: string;
    roomId: string;
    damageReportId?: string;
    title: string;
    description?: string;
    taskType: MaintenanceTaskType;
    priority: MaintenanceTaskPriority;
    status: MaintenanceTaskStatus;
    previousRoomStatus?: string;
    assignedToUserId?: string;
    isExternalContractor?: boolean;
    externalContractorName?: string;
    scheduledAt?: Date;
    completedAt?: Date;
    estimatedCost?: number;
    actualCost?: number;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;

    // Relations
    room?: {
        id: string;
        number: string;
        floor: number;
    };
    assignedToUser?: {
        id: string;
        name: string;
        email: string;
    };
    damageReport?: {
        id: string;
        description: string;
        status: string;
    };
}

export interface MaintenanceTaskCriteriaDto {
    startDate?: string;
    endDate?: string;
    page: number;
    limit: number;
    status?: MaintenanceTaskStatus;
    priority?: MaintenanceTaskPriority;
}

export interface MaintenanceTaskCriteriaResponseDto {
    data: MaintenanceTaskResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
