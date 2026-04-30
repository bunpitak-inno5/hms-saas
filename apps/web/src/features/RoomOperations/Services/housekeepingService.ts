import ApiService from '@/services/apisService';
import type {
  CreateHousekeepingDto,
  UpdateHousekeepingDto,
  HousekeepingResponseDto,
  HousekeepingCriteriaDto,
  HousekeepingCriteriaResponseDto
} from '@hms/shared';
import { TaskStatus } from '@hms/shared';
import { housekeepingStore } from '@/stores/housekeepingStore';

/**
 * HousekeepingService - Pure API service for housekeeping operations
 * All state management is handled by HousekeepingStore
 */
class HousekeepingService {

  // ============================================
  // API Methods
  // ============================================

  /**
   * Get all housekeeping tasks
   */
  async getAll(): Promise<HousekeepingResponseDto[]> {
    try {
      const response = await ApiService.get('/housekeeping');
      const tasks = response.data as HousekeepingResponseDto[];
      housekeepingStore.setTasks(tasks, tasks.length);
      return tasks;
    } catch (error) {
      console.error('Failed to fetch all housekeeping tasks:', error);
      throw error;
    }
  }

  /**
   * Get housekeeping task by ID
   */
  async getById(id: string): Promise<HousekeepingResponseDto> {
    try {
      const response = await ApiService.get(`/housekeeping/${id}`);
      return response.data as HousekeepingResponseDto;
    } catch (error) {
      console.error(`Failed to fetch housekeeping task ${id}:`, error);
      throw error;
    }
  }

  /**
   * Get tasks by criteria (with pagination and filters)
   */
  async getByCriteria(criteria: HousekeepingCriteriaDto): Promise<HousekeepingCriteriaResponseDto> {
    try {
      const response = await ApiService.post('/housekeeping/criteria', criteria);
      const result = response.data as HousekeepingCriteriaResponseDto;
      housekeepingStore.setTasks(result.data, result.total);
      housekeepingStore.setCurrentPage(result.page);
      return result;
    } catch (error) {
      console.error('Failed to fetch housekeeping tasks by criteria:', error);
      throw error;
    }
  }

  /**
   * Get tasks by room
   */
  async getByRoom(roomId: string): Promise<HousekeepingResponseDto[]> {
    try {
      const response = await ApiService.get(`/housekeeping/room/${roomId}`);
      return response.data as HousekeepingResponseDto[];
    } catch (error) {
      console.error(`Failed to fetch tasks for room ${roomId}:`, error);
      throw error;
    }
  }

  /**
   * Get tasks by status
   */
  async getByStatus(status: string): Promise<HousekeepingResponseDto[]> {
    try {
      const response = await ApiService.get(`/housekeeping/status/${status}`);
      return response.data as HousekeepingResponseDto[];
    } catch (error) {
      console.error(`Failed to fetch tasks by status ${status}:`, error);
      throw error;
    }
  }

  /**
   * Get tasks by assigned user
   */
  async getByAssignedUser(assignedToUserId: string): Promise<HousekeepingResponseDto[]> {
    try {
      const response = await ApiService.get(`/housekeeping/user/${assignedToUserId}`);
      return response.data as HousekeepingResponseDto[];
    } catch (error) {
      console.error(`Failed to fetch tasks for user ${assignedToUserId}:`, error);
      throw error;
    }
  }

  /**
   * Create new housekeeping task
   */
  async create(data: CreateHousekeepingDto): Promise<HousekeepingResponseDto> {
    try {
      const response = await ApiService.post('/housekeeping', data);
      const newTask = response.data as HousekeepingResponseDto;
      housekeepingStore.addTask(newTask);
      return newTask;
    } catch (error) {
      console.error('Failed to create housekeeping task:', error);
      throw error;
    }
  }

  /**
   * Update housekeeping task
   */
  async update(id: string, data: UpdateHousekeepingDto): Promise<HousekeepingResponseDto> {
    try {
      const response = await ApiService.patch(`/housekeeping/${id}`, data);
      const updatedTask = response.data as HousekeepingResponseDto;
      housekeepingStore.updateTask(id, updatedTask);
      return updatedTask;
    } catch (error) {
      console.error(`Failed to update housekeeping task ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete housekeeping task
   */
  async delete(id: string): Promise<void> {
    try {
      await ApiService.delete(`/housekeeping/${id}`);
      housekeepingStore.removeTask(id);
    } catch (error) {
      console.error(`Failed to delete housekeeping task ${id}:`, error);
      throw error;
    }
  }

  // ============================================
  // Helper Methods
  // ============================================

  /**
   * Update task status
   */
  async updateStatus(
    taskId: string,
    status: TaskStatus,
    completedAt?: Date
  ): Promise<HousekeepingResponseDto> {
    const updateData: UpdateHousekeepingDto = {
      status,
      completedAt,
    };
    return this.update(taskId, updateData);
  }

  /**
   * Cancel task
   */
  async cancelTask(id: string, reason?: string): Promise<HousekeepingResponseDto> {
    const updateData: UpdateHousekeepingDto = {
      status: TaskStatus.CANCELLED,
      notes: reason,
    };
    return this.update(id, updateData);
  }

  /**
   * Assign task to user
   */
  async assignTask(taskId: string, userId: string): Promise<HousekeepingResponseDto> {
    const updateData: UpdateHousekeepingDto = {
      assignedToUserId: userId,
      status: TaskStatus.PENDING,
    };
    return this.update(taskId, updateData);
  }

  /**
   * Start task (set status to in_progress)
   */
  async startTask(taskId: string): Promise<HousekeepingResponseDto> {
    const updateData: UpdateHousekeepingDto = {
      status: TaskStatus.IN_PROGRESS,
    };
    return this.update(taskId, updateData);
  }

  /**
   * Complete task
   */
  async completeTask(taskId: string, notes?: string): Promise<HousekeepingResponseDto> {
    const updateData: UpdateHousekeepingDto = {
      status: TaskStatus.COMPLETED,
      completedAt: new Date(),
      notes,
    };
    return this.update(taskId, updateData);
  }
}

export const housekeepingService = new HousekeepingService();
