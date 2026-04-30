import type { InspectionStatus, DamageSeverity } from '../enums'
import type { Room } from './room.types'
import type { User } from './auth.types'

// Inspection & Damage Types
export interface InspectionReport {
  id: string
  roomId: string
  room?: Room
  inspectedBy: string
  inspector?: User
  status: InspectionStatus
  overallCondition: string
  damages?: DamageReport[]
  notes?: string
  images?: string[]
  inspectionDate: string
  createdAt: string
  updatedAt: string
}

export interface DamageReport {
  id: string
  roomId: string
  room?: Room
  bookingId?: string
  damageMasterId: string
  damageMaster?: DamageMaster
  severity: DamageSeverity
  estimatedCost: number
  description?: string
  images?: string[]
  reportedBy: string
  reportedDate: string
  resolvedAt?: string
  createdAt: string
  updatedAt: string
}

export interface DamageMaster {
  id: string
  name: string
  nameEn?: string
  description?: string
  defaultCost: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}
