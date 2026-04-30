import { makeAutoObservable, runInAction } from 'mobx';
import type { RoomWithDetails } from './roomsStore';

export enum InspectionTaskStatus {
    PENDING = 'pending',       // รอตรวจ
    COMPLETED = 'completed',   // ตรวจเสร็จ
}

export interface DamageItem {
    id: string;
    damageItemMasterId?: string; // Real ID from DamageItemMaster
    name: string;
    description: string;
    quantity: number;
    repairCost: number;
    photos: string[];
}

export interface MinibarItem {
    id: string;
    productId?: string; // Real product ID from database
    productName: string;
    quantity: number;
    unitPrice: number;
    total: number;
}

export interface InspectionTask {
    id: string;
    checkoutSessionId: string;
    room: RoomWithDetails;
    guestName: string;
    status: InspectionTaskStatus;
    createdAt: Date;
    inspectionId?: string; // ID from backend database

    // Inspection results
    damageItems: DamageItem[];
    minibarItems: MinibarItem[];
    notes: string;
    inspectedBy?: string;
    inspectedAt?: Date;
}

class InspectionStore {
    tasks: Map<string, InspectionTask> = new Map();
    activeTaskId: string | null = null;

    // Dialog state
    showInspectionDialog: boolean = false;
    inspectionTaskId: string | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // ============================================
    // Task Management
    // ============================================

    /**
     * Create inspection task from checkout
     */
    createTask(
        checkoutSessionId: string,
        room: RoomWithDetails,
        guestName: string
    ): InspectionTask {
        const taskId = `inspection-${room.id}-${Date.now()}`;

        const task: InspectionTask = {
            id: taskId,
            checkoutSessionId,
            room,
            guestName,
            status: InspectionTaskStatus.PENDING,
            createdAt: new Date(),
            damageItems: [],
            minibarItems: [],
            notes: '',
        };

        runInAction(() => {
            this.tasks.set(taskId, task);

            // Set as active if first task
            if (this.tasks.size === 1) {
                this.activeTaskId = taskId;
            }
        });

        return task;
    }

    /**
     * Set active task
     */
    setActiveTask(taskId: string) {
        runInAction(() => {
            this.activeTaskId = taskId;
        });
    }

    /**
     * Set backend inspection ID for a task
     */
    setInspectionId(taskId: string, inspectionId: string) {
        const task = this.tasks.get(taskId);
        if (!task) return;

        runInAction(() => {
            task.inspectionId = inspectionId;
            this.tasks.set(taskId, task);
        });
    }

    /**
     * Complete inspection
     */
    completeInspection(
        taskId: string,
        damageItems: DamageItem[],
        minibarItems: MinibarItem[],
        notes: string
    ) {
        const task = this.tasks.get(taskId);
        if (!task) return;

        runInAction(() => {
            task.status = InspectionTaskStatus.COMPLETED;
            task.damageItems = damageItems;
            task.minibarItems = minibarItems;
            task.notes = notes;
            task.inspectedAt = new Date();

            this.tasks.set(taskId, task);

            // Close dialog
            this.showInspectionDialog = false;
            this.inspectionTaskId = null;
        });
    }

    /**
     * Remove completed task
     */
    removeTask(taskId: string) {
        runInAction(() => {
            this.tasks.delete(taskId);

            // Update active task
            if (this.activeTaskId === taskId) {
                const remaining = this.tasksArray;
                this.activeTaskId = remaining[0]?.id || null;
            }
        });
    }

    /**
     * Cancel task (when checkout is cancelled)
     */
    cancelTask(taskId: string) {
        runInAction(() => {
            this.tasks.delete(taskId);

            // Update active task
            if (this.activeTaskId === taskId) {
                const remaining = this.tasksArray;
                this.activeTaskId = remaining[0]?.id || null;
            }

            // Close dialog if this task was being inspected
            if (this.inspectionTaskId === taskId) {
                this.showInspectionDialog = false;
                this.inspectionTaskId = null;
            }
        });
    }

    // ============================================
    // Dialog Management
    // ============================================

    openInspectionDialog(taskId: string) {
        runInAction(() => {
            this.showInspectionDialog = true;
            this.inspectionTaskId = taskId;
        });
    }

    closeInspectionDialog() {
        runInAction(() => {
            this.showInspectionDialog = false;
            this.inspectionTaskId = null;
        });
    }

    // ============================================
    // Computed Properties
    // ============================================

    get tasksArray(): InspectionTask[] {
        return Array.from(this.tasks.values());
    }

    get pendingTasks(): InspectionTask[] {
        return this.tasksArray.filter(t => t.status === InspectionTaskStatus.PENDING);
    }

    get completedTasks(): InspectionTask[] {
        return this.tasksArray.filter(t => t.status === InspectionTaskStatus.COMPLETED);
    }

    get activeTask(): InspectionTask | null {
        return this.activeTaskId
            ? this.tasks.get(this.activeTaskId) || null
            : null;
    }

    get inspectionTask(): InspectionTask | null {
        return this.inspectionTaskId
            ? this.tasks.get(this.inspectionTaskId) || null
            : null;
    }
}

export const inspectionStore = new InspectionStore();
