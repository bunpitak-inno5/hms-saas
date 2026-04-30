import type { HousekeepingTaskType, TaskStatus, TaskPriority } from '../enums'
import type { Room } from './room.types'
import type { User } from './auth.types'

// Housekeeping & Maintenance Types
export interface HousekeepingTask {
  id: string
  roomId: string
  room?: Room
  assignedTo?: string
  assignedUser?: User
  taskType: HousekeepingTaskType
  status: TaskStatus
  priority: TaskPriority
  notes?: string
  startedAt?: string
  completedAt?: string
  createdAt: string
  updatedAt: string
}

export interface MaintenanceTask {
  id: string
  roomId: string
  room?: Room
  assignedTo?: string
  assignedUser?: User
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  category: string
  reportedBy?: string
  images?: string[]
  startedAt?: string
  completedAt?: string
  createdAt: string
  updatedAt: string
}
