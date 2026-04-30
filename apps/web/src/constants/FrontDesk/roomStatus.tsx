import React from 'react';
import {
    CheckCircle as CheckCircleIcon,
    Person as PersonIcon,
    CalendarToday as CalendarTodayIcon,
    CleaningServices as CleaningServicesIcon,
    Build as BuildIcon,
    MeetingRoom as MeetingRoomIcon,
    Search as SearchIcon,
    Schedule as ScheduleIcon,
} from '@mui/icons-material';
import { RoomStatus as SharedRoomStatus, CleanStatus } from '@hms/shared';
import type { RoomWithDetails } from '@/stores';

/**
 * UI Room Status Types (5 สถานะทางกายภาพสำหรับ UI)
 * แมปจาก @hms/shared RoomStatus + CleanStatus:
 * 1. vacant - ห้องว่าง พร้อมขาย (AVAILABLE + CLEAN)
 * 2. occupied - มีแขกพักอยู่ (OCCUPIED)
 * 3. pending_cleaning - รอทำความสะอาด (AVAILABLE + DIRTY) - ตรวจเสร็จแล้ว รอแม่บ้าน
 * 4. cleaning - กำลังทำความสะอาด (AVAILABLE + CLEANING)
 * 5. maintenance - ซ่อมบำรุง (MAINTENANCE)
 * 
 * Note: 'reserved' ถูกลบออกจากสถานะห้อง - ดูการจองใน Reservation Calendar แทน
 */
export type UIRoomStatus =
    | 'vacant'              // ห้องว่าง พร้อมเช็คอิน
    | 'occupied'            // มีแขกพักอยู่
    | 'pending_cleaning'    // รอทำความสะอาด (ตรวจเสร็จแล้ว)
    | 'cleaning'            // กำลังทำความสะอาด
    | 'maintenance';        // ซ่อมบำรุง

export interface StatusOption {
    value: UIRoomStatus;
    label: string;
    color: string; // hex color for UI
    icon: string;
}

/**
 * Map Room to UI Status
 * แปลงจาก @hms/shared RoomStatus + CleanStatus เป็น UI Status
 */
export function getUIRoomStatus(room: RoomWithDetails): UIRoomStatus {
    // 1. occupied - มีแขกพักอยู่
    if (room.status === SharedRoomStatus.OCCUPIED) {
        return 'occupied';
    }

    // 2. maintenance - ซ่อมบำรุง
    if (room.status === SharedRoomStatus.MAINTENANCE) {
        return 'maintenance';
    }

    // 3-5: AVAILABLE แบ่งตาม CleanStatus
    if (room.status === SharedRoomStatus.AVAILABLE) {
        // 3. pending_cleaning - รอทำความสะอาด (ตรวจเสร็จแล้ว รอแม่บ้าน)
        if (room.cleanStatus === CleanStatus.DIRTY) {
            return 'pending_cleaning';
        }

        // 4. cleaning - กำลังทำความสะอาด
        if (room.cleanStatus === CleanStatus.CLEANING) {
            return 'cleaning';
        }

        // 5. vacant - ห้องว่าง พร้อมขาย (CLEAN หรือ INSPECTED)
        return 'vacant';
    }

    // Default fallback
    return 'vacant';
}

/**
 * Room Status Options (5 สถานะทางกายภาพ + จองวันนี้)
 * แสดงใน Static Cards และ Status Filter
 * Note: ไม่รวม 'reserved' - ดูการจองใน Reservation Calendar แทน
 */
export const STATUS_OPTIONS: StatusOption[] = [
    { value: 'vacant', label: 'ว่าง', color: '#10b981', icon: 'MeetingRoom' },
    { value: 'occupied', label: 'มีแขก', color: '#ef4444', icon: 'Person' },
    { value: 'pending_cleaning', label: 'รอทำความสะอาด', color: '#f59e0b', icon: 'Schedule' },
    { value: 'cleaning', label: 'กำลังทำความสะอาด', color: '#8b5cf6', icon: 'CleaningServices' },
    { value: 'maintenance', label: 'ซ่อมบำรุง', color: '#f97316', icon: 'Build' }
];

/**
 * Extended status for UI display (ไม่รวม reserved_today)
 */
export const EXTENDED_STATUS_MAP: Record<string, { label: string; color: string; icon: string; }> = {
    vacant: { label: 'ว่าง', color: '#10b981', icon: 'MeetingRoom' },
    occupied: { label: 'มีแขก', color: '#ef4444', icon: 'Person' },
    pending_cleaning: { label: 'รอทำความสะอาด', color: '#f59e0b', icon: 'Schedule' },
    cleaning: { label: 'กำลังทำความสะอาด', color: '#8b5cf6', icon: 'CleaningServices' },
    maintenance: { label: 'ซ่อมบำรุง', color: '#f97316', icon: 'Build' }
};

/**
 * Get Status Icon with color
 * @param iconOrStatus - Icon name หรือ Status value
 * @returns React Icon Node
 */
export function getStatusIcon(iconOrStatus: string): React.ReactNode {
    // Find status from extended map first
    let colorHex: string | undefined;
    let iconName: string = iconOrStatus;

    if (iconOrStatus in EXTENDED_STATUS_MAP) {
        colorHex = EXTENDED_STATUS_MAP[iconOrStatus].color;
        iconName = EXTENDED_STATUS_MAP[iconOrStatus].icon;
    } else {
        // Fallback to STATUS_OPTIONS
        const statusOpt = STATUS_OPTIONS.find(o => o.value === iconOrStatus);
        if (statusOpt) {
            colorHex = statusOpt.color;
            iconName = statusOpt.icon;
        }
    }

    const nodeFor = (name: string) => {
        switch (name) {
            case 'CheckCircle':
                return <CheckCircleIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'Person':
                return <PersonIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'CalendarToday':
                return <CalendarTodayIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'CleaningServices':
                return <CleaningServicesIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'Build':
                return <BuildIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'MeetingRoom':
                return <MeetingRoomIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'Search':
                return <SearchIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'Schedule':
                return <ScheduleIcon sx={colorHex ? { color: colorHex } : undefined} />;
            default:
                return <CheckCircleIcon sx={colorHex ? { color: colorHex } : undefined} />;
        }
    };

    // Use icon name to render
    return nodeFor(iconName);
}

/**
 * Get Status Text (Thai)
 * @param status - UI Room status or extended status
 * @returns Thai label
 */
export function getStatusText(status: UIRoomStatus | string): string {
    // Check extended status map first (includes reserved_today)
    if (status in EXTENDED_STATUS_MAP) {
        return EXTENDED_STATUS_MAP[status].label;
    }
    // Fallback to STATUS_OPTIONS
    const opt = STATUS_OPTIONS.find(o => o.value === (status as UIRoomStatus));
    return opt ? opt.label : status;
}

/**
 * Get Status Color (Hex)
 * @param status - UI Room status or extended status
 * @returns Hex color string
 */
export function getStatusColor(status: UIRoomStatus | string): string {
    // Check extended status map first (includes reserved_today)
    if (status in EXTENDED_STATUS_MAP) {
        return EXTENDED_STATUS_MAP[status].color;
    }
    // Fallback to STATUS_OPTIONS
    const opt = STATUS_OPTIONS.find(o => o.value === (status as UIRoomStatus));
    return opt ? opt.color : '#757575';
}

/**
 * Get MUI Chip Color
 * @param status - UI Room status
 * @returns MUI Chip color
 */
export function getStatusChipColor(
    status: UIRoomStatus | string
): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' {
    switch (status as UIRoomStatus) {
        case 'vacant':
            return 'success';
        case 'occupied':
            return 'error';
        case 'pending_cleaning':
            return 'warning';
        case 'cleaning':
            return 'info';
        case 'maintenance':
            return 'secondary';
        default:
            return 'default';
    }
}

export default {
    STATUS_OPTIONS,
    EXTENDED_STATUS_MAP,
    getUIRoomStatus,
    getStatusIcon,
    getStatusText,
    getStatusColor,
    getStatusChipColor
};
