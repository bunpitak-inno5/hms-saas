import { MaintenanceTaskStatus, MaintenanceTaskPriority } from '../../enums/maintenance-task.enum';

export interface MaintenanceTaskPageOptionsDto {
    hotelId?: string;
    roomId?: string;
    status?: MaintenanceTaskStatus;
    priority?: MaintenanceTaskPriority;
    assignedToUserId?: string;
    page?: number;
    limit?: number;
}
