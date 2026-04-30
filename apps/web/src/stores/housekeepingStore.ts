import { makeAutoObservable } from 'mobx';
import {
    HousekeepingResponseDto,
    HousekeepingTaskType,
    TaskStatus,
} from '@hms/shared';

export { HousekeepingTaskType, TaskStatus };
export type HousekeepingTask = HousekeepingResponseDto;

export interface HousekeepingStatistics {
    roomsNeedingCleaning: number;
    inProgressTasks: number;
    pendingTasks: number;
    completedTasksToday: number;
    pendingDamageReports: number;
    availableStaff: number;
}

class HousekeepingStore {
    tasks: Map<string, HousekeepingTask> = new Map();

    // UI State
    searchQuery: string = '';
    statusFilter: TaskStatus | 'all' = 'all';
    taskTypeFilter: HousekeepingTaskType | 'all' = 'all';
    assignedUserFilter: string = '';
    roomFilter: string = '';

    // Pagination
    currentPage: number = 1;
    pageSize: number = 9;
    totalTasks: number = 0;

    // Selected task
    selectedTask: HousekeepingTask | null = null;
    showDetailModal: boolean = false;

    // Form dialog
    showFormDialog: boolean = false;
    editingTask: HousekeepingTask | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // ============================================
    // Computed
    // ============================================

    get filteredTasks(): HousekeepingTask[] {
        let filtered = Array.from(this.tasks.values());

        // Status filter
        if (this.statusFilter !== 'all') {
            filtered = filtered.filter(t => t.status === this.statusFilter);
        }

        // Task type filter
        if (this.taskTypeFilter !== 'all') {
            filtered = filtered.filter(t => t.task === this.taskTypeFilter);
        }

        // Room filter
        if (this.roomFilter) {
            filtered = filtered.filter(t => t.roomId === this.roomFilter);
        }

        // Assigned user filter
        if (this.assignedUserFilter) {
            filtered = filtered.filter(t => t.assignedToUserId === this.assignedUserFilter);
        }

        // Search filter
        if (this.searchQuery.trim()) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(t =>
                t.notes?.toLowerCase().includes(query) ||
                t.roomId?.toLowerCase().includes(query)
            );
        }

        // Sort by scheduled date
        filtered.sort((a, b) => {
            if (a.scheduledAt && b.scheduledAt) {
                return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
            }
            return 0;
        });

        return filtered;
    }

    get stats(): HousekeepingStatistics {
        const all = Array.from(this.tasks.values());
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        return {
            roomsNeedingCleaning: 0, // This should come from RoomsStore
            inProgressTasks: all.filter(t => t.status === 'in_progress').length,
            pendingTasks: all.filter(t => t.status === 'pending').length,
            completedTasksToday: all.filter(t =>
                t.status === 'completed' &&
                t.completedAt &&
                new Date(t.completedAt) >= todayStart
            ).length,
            pendingDamageReports: 0, // This should come from DamageReportsStore if exists
            availableStaff: 0, // This should come from UsersStore
        };
    }

    get tasksByStatus() {
        const all = Array.from(this.tasks.values());
        return {
            pending: all.filter(t => t.status === 'pending'),
            in_progress: all.filter(t => t.status === 'in_progress'),
            completed: all.filter(t => t.status === 'completed'),
            cancelled: all.filter(t => t.status === 'cancelled'),
        };
    }

    get totalPages(): number {
        return Math.ceil(this.totalTasks / this.pageSize);
    }

    // ============================================
    // Actions: Data Management
    // ============================================

    setTasks(tasks: HousekeepingTask[], total?: number): void {
        this.tasks.clear();
        tasks.forEach(task => {
            this.tasks.set(task.id, task);
        });
        if (total !== undefined) {
            this.totalTasks = total;
        }
    }

    addTask(task: HousekeepingTask): void {
        this.tasks.set(task.id, task);
        this.totalTasks += 1;
    }

    updateTask(taskId: string, updates: Partial<HousekeepingTask>): void {
        const task = this.tasks.get(taskId);
        if (task) {
            this.tasks.set(taskId, { ...task, ...updates });
        }
    }

    removeTask(taskId: string): void {
        this.tasks.delete(taskId);
        this.totalTasks = Math.max(0, this.totalTasks - 1);
    }

    getTaskById(taskId: string): HousekeepingTask | undefined {
        return this.tasks.get(taskId);
    }

    getActiveTaskByRoomId(roomId: string): HousekeepingTask | undefined {
        return Array.from(this.tasks.values()).find(
            task => task.roomId === roomId &&
                (task.status === 'pending' || task.status === 'in_progress')
        );
    }

    // ============================================
    // Actions: UI State
    // ============================================

    setSearchQuery(query: string): void {
        this.searchQuery = query;
    }

    setStatusFilter(status: TaskStatus | 'all'): void {
        this.statusFilter = status;
    }

    setTaskTypeFilter(taskType: HousekeepingTaskType | 'all'): void {
        this.taskTypeFilter = taskType;
    }

    setAssignedUserFilter(userId: string): void {
        this.assignedUserFilter = userId;
    }

    setRoomFilter(roomId: string): void {
        this.roomFilter = roomId;
    }

    setCurrentPage(page: number): void {
        this.currentPage = page;
    }

    setPageSize(size: number): void {
        this.pageSize = size;
    }

    selectTask(task: HousekeepingTask | null): void {
        this.selectedTask = task;
        this.showDetailModal = !!task;
    }

    closeDetailModal(): void {
        this.showDetailModal = false;
        this.selectedTask = null;
    }

    openFormDialog(task?: HousekeepingTask): void {
        this.showFormDialog = true;
        this.editingTask = task || null;
    }

    closeFormDialog(): void {
        this.showFormDialog = false;
        this.editingTask = null;
    }

    // ============================================
    // Actions: Reset
    // ============================================

    reset(): void {
        this.tasks.clear();
        this.searchQuery = '';
        this.statusFilter = 'all';
        this.taskTypeFilter = 'all';
        this.assignedUserFilter = '';
        this.roomFilter = '';
        this.currentPage = 1;
        this.totalTasks = 0;
        this.selectedTask = null;
        this.showDetailModal = false;
        this.showFormDialog = false;
        this.editingTask = null;
    }
}

export const housekeepingStore = new HousekeepingStore();
