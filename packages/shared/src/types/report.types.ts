// Dashboard & Report Types
export interface DashboardMetrics {
  totalRooms: number
  availableRooms: number
  occupiedRooms: number
  maintenanceRooms: number
  occupancyRate: number
  todayCheckIns: number
  todayCheckOuts: number
  todayRevenue: number
  pendingTasks: number
}

export interface RevenueReport {
  date: string
  roomRevenue: number
  consumptionRevenue: number
  totalRevenue: number
  bookingCount: number
}

export interface OccupancyReport {
  date: string
  totalRooms: number
  occupiedRooms: number
  occupancyRate: number
}
