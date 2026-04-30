import ApiService from '@/services/apisService';
import {
    PageDto,
    CreateMaintenanceTaskDto,
    UpdateMaintenanceTaskDto,
    MaintenanceTaskResponseDto,
    MaintenanceTaskPageOptionsDto,
    MaintenanceTaskCriteriaDto,
    MaintenanceTaskCriteriaResponseDto,
    MaintenanceTaskType,
    MaintenanceTaskPriority,
    MaintenanceTaskStatus,
} from '@hms/shared';

// Re-export types and enums
export { MaintenanceTaskType, MaintenanceTaskPriority, MaintenanceTaskStatus };
export type {
    MaintenanceTaskResponseDto as MaintenanceTask,
    CreateMaintenanceTaskDto,
    UpdateMaintenanceTaskDto,
};

class MaintenanceService {
    private readonly basePath = '/maintenance-tasks';

    /**
     * Get all maintenance tasks with optional filters
     */
    async getAll(params?: MaintenanceTaskPageOptionsDto): Promise<PageDto<MaintenanceTaskResponseDto>> {
        const response = await ApiService.get<PageDto<MaintenanceTaskResponseDto>>(
            this.basePath,
            { params }
        );
        return response.data;
    }

    /**
     * Get tasks by hotel ID
     */
    async getByHotel(
        hotelId: string,
        params?: MaintenanceTaskPageOptionsDto
    ): Promise<PageDto<MaintenanceTaskResponseDto>> {
        const response = await ApiService.get<PageDto<MaintenanceTaskResponseDto>>(
            `${this.basePath}/hotel/${hotelId}`,
            { params }
        );
        return response.data;
    }

    /**
     * Get tasks by room ID
     */
    async getByRoom(roomId: string): Promise<MaintenanceTaskResponseDto[]> {
        const response = await ApiService.get<MaintenanceTaskResponseDto[]>(
            `${this.basePath}/room/${roomId}`
        );
        return response.data;
    }

    /**
     * Get tasks by status
     */
    async getByStatus(status: string): Promise<MaintenanceTaskResponseDto[]> {
        const response = await ApiService.get<MaintenanceTaskResponseDto[]>(
            `${this.basePath}/status/${status}`
        );
        return response.data;
    }

    /**
     * Get a single maintenance task by ID
     */
    async getById(id: string): Promise<MaintenanceTaskResponseDto> {
        const response = await ApiService.get<MaintenanceTaskResponseDto>(`${this.basePath}/${id}`);
        return response.data;
    }

    /**
     * Create a new maintenance task
     */
    async create(data: CreateMaintenanceTaskDto): Promise<MaintenanceTaskResponseDto> {
        const response = await ApiService.post<MaintenanceTaskResponseDto>(this.basePath, data);
        return response.data;
    }

    /**
     * Update an existing maintenance task
     */
    async update(id: string, data: UpdateMaintenanceTaskDto): Promise<MaintenanceTaskResponseDto> {
        const response = await ApiService.patch<MaintenanceTaskResponseDto>(`${this.basePath}/${id}`, data);
        return response.data;
    }

    /**
     * Delete a maintenance task
     */
    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.basePath}/${id}`);
    }

    /**
     * Assign task to a user
     */
    async assignTask(id: string, assignedToUserId: string): Promise<MaintenanceTaskResponseDto> {
        const response = await ApiService.patch<MaintenanceTaskResponseDto>(
            `${this.basePath}/${id}/assign`,
            { assignedToUserId }
        );
        return response.data;
    }

    /**
     * Complete a task
     */
    async completeTask(
        id: string,
        data: { actualCost?: number; notes?: string; }
    ): Promise<MaintenanceTaskResponseDto> {
        const response = await ApiService.patch<MaintenanceTaskResponseDto>(
            `${this.basePath}/${id}/complete`,
            data
        );
        return response.data;
    }

    /**
     * Get statistics
     */
    async getStatistics(hotelId?: string): Promise<Record<string, number>> {
        const params = hotelId ? { hotelId } : undefined;
        const response = await ApiService.get<Record<string, number>>(
            `${this.basePath}/statistics`,
            { params }
        );
        return response.data;
    }

    /**
     * Get maintenance tasks by criteria with pagination and filters
     */
    async getByCriteria(criteria: MaintenanceTaskCriteriaDto): Promise<MaintenanceTaskCriteriaResponseDto> {
        const response = await ApiService.post<MaintenanceTaskCriteriaResponseDto>(
            `${this.basePath}/criteria`,
            criteria
        );
        return response.data;
    }
}

export const maintenanceService = new MaintenanceService();
