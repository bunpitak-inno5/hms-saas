// Central export point for all stores
export { productsStore } from './productsStore';
export { usersStore } from './usersStore';
export { damageItemsStore } from './damageItemsStore';
export { amenitiesMasterStore } from './amenitiesMasterStore';
export { roomTypesStore } from './roomTypesStore';
export { roomsStore } from './roomsStore';
export { checkoutStore } from './checkoutStore';
export { inspectionStore } from './inspectionStore';
export { reservationsStore } from './reservationsStore';
export { checkinStore } from './checkinStore';
export { maintenanceTasksStore } from './maintenanceTasksStore';
export { housekeepingStore } from './housekeepingStore';
export { hotelsStore } from './hotelsStore';
export { transactionStore } from './transactionStore';
export { vendorStore } from './vendorStore';
export { inventoryStore } from './inventoryStore';
export { revenueReportStore } from './revenueReportStore';
export { roomManagementStore } from './roomManagementStore';
export { roomTransfersStore } from './roomTransfersStore';
export { dashboardStore } from './dashboardStore';
export type { QuickActionType } from './roomManagementStore';

// Re-export types
export type { RoomWithDetails } from './roomsStore';
export type { Reservation } from './reservationsStore';
export type { MaintenanceTask } from './maintenanceTasksStore';
export { MaintenanceTaskType, MaintenanceTaskPriority, MaintenanceTaskStatus } from './maintenanceTasksStore';
export type { HousekeepingTask } from './housekeepingStore';
export { HousekeepingTaskType, TaskStatus } from './housekeepingStore';

