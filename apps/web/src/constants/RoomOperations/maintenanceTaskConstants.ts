import { MaintenanceTaskStatus, MaintenanceTaskPriority, MaintenanceTaskType } from '@hms/shared';
import {
    Build as RepairIcon,
    SwapHoriz as ReplacementIcon,
    Search as InspectionIcon,
    Schedule as PreventiveIcon,
    Warning as EmergencyIcon,
    MoreHoriz as OtherIcon,
} from '@mui/icons-material';

/**
 * Get task status text (Thai)
 */
export function getTaskStatusText(status: MaintenanceTaskStatus | string): string {
    const statusMap: Record<string, string> = {
        [MaintenanceTaskStatus.PENDING]: 'รอดำเนินการ',
        [MaintenanceTaskStatus.ASSIGNED]: 'มอบหมายแล้ว',
        [MaintenanceTaskStatus.IN_PROGRESS]: 'กำลังดำเนินการ',
        [MaintenanceTaskStatus.COMPLETED]: 'เสร็จสิ้น',
        [MaintenanceTaskStatus.CANCELLED]: 'ยกเลิก',
        [MaintenanceTaskStatus.ON_HOLD]: 'พักการดำเนินการ',
    };
    return statusMap[status] || status;
}

/**
 * Get task status color
 */
export function getTaskStatusColor(status: MaintenanceTaskStatus | string): string {
    const colorMap: Record<string, string> = {
        [MaintenanceTaskStatus.PENDING]: '#f59e0b', // amber
        [MaintenanceTaskStatus.ASSIGNED]: '#3b82f6', // blue
        [MaintenanceTaskStatus.IN_PROGRESS]: '#8b5cf6', // purple
        [MaintenanceTaskStatus.COMPLETED]: '#10b981', // green
        [MaintenanceTaskStatus.CANCELLED]: '#ef4444', // red
        [MaintenanceTaskStatus.ON_HOLD]: '#6b7280', // gray
    };
    return colorMap[status] || '#6b7280';
}

/**
 * Get task status chip color (for MUI Chip)
 */
export function getTaskStatusChipColor(status: MaintenanceTaskStatus | string): string {
    const colorMap: Record<string, string> = {
        [MaintenanceTaskStatus.PENDING]: '#fef3c7',
        [MaintenanceTaskStatus.ASSIGNED]: '#dbeafe',
        [MaintenanceTaskStatus.IN_PROGRESS]: '#ede9fe',
        [MaintenanceTaskStatus.COMPLETED]: '#d1fae5',
        [MaintenanceTaskStatus.CANCELLED]: '#fee2e2',
        [MaintenanceTaskStatus.ON_HOLD]: '#f3f4f6',
    };
    return colorMap[status] || '#f3f4f6';
}

/**
 * Get priority text (Thai)
 */
export function getPriorityText(priority: MaintenanceTaskPriority | string): string {
    const priorityMap: Record<string, string> = {
        [MaintenanceTaskPriority.LOW]: 'ต่ำ',
        [MaintenanceTaskPriority.MEDIUM]: 'ปานกลาง',
        [MaintenanceTaskPriority.HIGH]: 'สูง',
        [MaintenanceTaskPriority.URGENT]: 'ด่วนมาก',
    };
    return priorityMap[priority] || priority;
}

/**
 * Get priority color
 */
export function getPriorityColor(priority: MaintenanceTaskPriority | string): string {
    const colorMap: Record<string, string> = {
        [MaintenanceTaskPriority.LOW]: '#10b981', // green
        [MaintenanceTaskPriority.MEDIUM]: '#3b82f6', // blue
        [MaintenanceTaskPriority.HIGH]: '#f59e0b', // amber
        [MaintenanceTaskPriority.URGENT]: '#ef4444', // red
    };
    return colorMap[priority] || '#6b7280';
}

/**
 * Get task type text (Thai)
 */
export function getTaskTypeText(taskType: MaintenanceTaskType | string): string {
    const typeMap: Record<string, string> = {
        [MaintenanceTaskType.REPAIR]: 'ซ่อมแซม',
        [MaintenanceTaskType.REPLACEMENT]: 'เปลี่ยนใหม่',
        [MaintenanceTaskType.INSPECTION]: 'ตรวจสอบ',
        [MaintenanceTaskType.PREVENTIVE]: 'บำรุงรักษา',
        [MaintenanceTaskType.EMERGENCY]: 'ฉุกเฉิน',
        [MaintenanceTaskType.OTHER]: 'อื่นๆ',
    };
    return typeMap[taskType] || taskType;
}

/**
 * Get task type icon
 */
export function getTaskTypeIcon(taskType: MaintenanceTaskType | string) {
    const iconMap: Record<string, React.ComponentType> = {
        [MaintenanceTaskType.REPAIR]: RepairIcon,
        [MaintenanceTaskType.REPLACEMENT]: ReplacementIcon,
        [MaintenanceTaskType.INSPECTION]: InspectionIcon,
        [MaintenanceTaskType.PREVENTIVE]: PreventiveIcon,
        [MaintenanceTaskType.EMERGENCY]: EmergencyIcon,
        [MaintenanceTaskType.OTHER]: OtherIcon,
    };
    return iconMap[taskType] || OtherIcon;
}

/**
 * Get task type color
 */
export function getTaskTypeColor(taskType: MaintenanceTaskType | string): string {
    const colorMap: Record<string, string> = {
        [MaintenanceTaskType.REPAIR]: '#f59e0b',
        [MaintenanceTaskType.REPLACEMENT]: '#3b82f6',
        [MaintenanceTaskType.INSPECTION]: '#8b5cf6',
        [MaintenanceTaskType.PREVENTIVE]: '#10b981',
        [MaintenanceTaskType.EMERGENCY]: '#ef4444',
        [MaintenanceTaskType.OTHER]: '#6b7280',
    };
    return colorMap[taskType] || '#6b7280';
}
