export enum MaintenanceTaskType {
    REPAIR = 'repair',
    REPLACEMENT = 'replacement',
    INSPECTION = 'inspection',
    PREVENTIVE = 'preventive',
    EMERGENCY = 'emergency',
    OTHER = 'other',
}

export enum MaintenanceTaskPriority {
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high',
    URGENT = 'urgent',
}

export enum MaintenanceTaskStatus {
    PENDING = 'pending',
    ASSIGNED = 'assigned',
    IN_PROGRESS = 'in_progress',
    COMPLETED = 'completed',
    CANCELLED = 'cancelled',
    ON_HOLD = 'on_hold',
}

