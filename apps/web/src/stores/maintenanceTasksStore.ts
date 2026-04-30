import { makeAutoObservable } from 'mobx';
import {
    MaintenanceTaskResponseDto,
    MaintenanceTaskType,
    MaintenanceTaskPriority,
    MaintenanceTaskStatus
} from '@hms/shared';

export { MaintenanceTaskType, MaintenanceTaskPriority, MaintenanceTaskStatus };
export type MaintenanceTask = MaintenanceTaskResponseDto;

class MaintenanceTasksStore {
    tasks: Map<string, MaintenanceTask> = new Map();

    // UI State
    searchQuery: string = '';
    statusFilter: MaintenanceTaskStatus | 'all' = 'all';
    priorityFilter: MaintenanceTaskPriority | 'all' = 'all';
    roomFilter: string = '';

    // Selected task
    selectedTask: MaintenanceTask | null = null;
    showDetailModal: boolean = false;

    // Form dialog
    showFormDialog: boolean = false;
    editingTask: MaintenanceTask | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // ============================================
    // Computed
    // ============================================

    get filteredTasks(): MaintenanceTask[] {
        if (!this.tasks) {
            return [];
        }

        let filtered = Array.from(this.tasks.values());

        // Status filter
        if (this.statusFilter !== 'all') {
            filtered = filtered.filter(t => t.status === this.statusFilter);
        }

        // Priority filter
        if (this.priorityFilter !== 'all') {
            filtered = filtered.filter(t => t.priority === this.priorityFilter);
        }

        // Room filter
        if (this.roomFilter) {
            filtered = filtered.filter(t => t.roomId === this.roomFilter);
        }

        // Search filter
        if (this.searchQuery.trim()) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(t =>
                t.title.toLowerCase().includes(query) ||
                t.description?.toLowerCase().includes(query) ||
                t.room?.number.toLowerCase().includes(query) ||
                t.assignedToUser?.name.toLowerCase().includes(query)
            );
        }

        // Sort by priority (urgent first) then by scheduled date
        filtered.sort((a, b) => {
            const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
            const priorityDiff = priorityOrder[a.priority as keyof typeof priorityOrder] - priorityOrder[b.priority as keyof typeof priorityOrder];
            if (priorityDiff !== 0) return priorityDiff;

            if (a.scheduledAt && b.scheduledAt) {
                return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
            }
            return 0;
        });

        return filtered;
    }

    get stats() {
        const all = Array.from(this.tasks.values());
        return {
            total: all.length,
            pending: all.filter(t => t.status === MaintenanceTaskStatus.PENDING).length,
            assigned: all.filter(t => t.status === MaintenanceTaskStatus.ASSIGNED).length,
            inProgress: all.filter(t => t.status === MaintenanceTaskStatus.IN_PROGRESS).length,
            completed: all.filter(t => t.status === MaintenanceTaskStatus.COMPLETED).length,
            cancelled: all.filter(t => t.status === MaintenanceTaskStatus.CANCELLED).length,
            onHold: all.filter(t => t.status === MaintenanceTaskStatus.ON_HOLD).length,
            urgent: all.filter(t => t.priority === MaintenanceTaskPriority.URGENT && t.status !== MaintenanceTaskStatus.COMPLETED).length,
            high: all.filter(t => t.priority === MaintenanceTaskPriority.HIGH && t.status !== MaintenanceTaskStatus.COMPLETED).length,
        };
    }

    // ============================================
    // Actions: UI State
    // ============================================

    setSearchQuery(query: string): void {
        this.searchQuery = query;
    }

    setStatusFilter(status: MaintenanceTaskStatus | 'all'): void {
        this.statusFilter = status;
    }

    setPriorityFilter(priority: MaintenanceTaskPriority | 'all'): void {
        this.priorityFilter = priority;
    }

    setRoomFilter(roomId: string): void {
        this.roomFilter = roomId;
    }

    selectTask(task: MaintenanceTask | null): void {
        this.selectedTask = task;
        this.showDetailModal = !!task;
    }

    closeDetailModal(): void {
        this.showDetailModal = false;
        this.selectedTask = null;
    }

    openFormDialog(task?: MaintenanceTask): void {
        this.showFormDialog = true;
        this.editingTask = task || null;
    }

    closeFormDialog(): void {
        this.showFormDialog = false;
        this.editingTask = null;
    }

}

export const maintenanceTasksStore = new MaintenanceTasksStore();
