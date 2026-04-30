// Task Enums
export enum HousekeepingTaskType {
  CLEANING = 'cleaning',
  INSPECTION = 'inspection',
  DEEP_CLEAN = 'deep_clean',
  TURNDOWN = 'turndown',
}

export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}
