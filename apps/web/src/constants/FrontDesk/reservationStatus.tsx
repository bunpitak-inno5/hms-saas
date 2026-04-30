import React from 'react';
import {
    Schedule as ScheduleIcon,
    CheckCircle as CheckCircleIcon,
    MeetingRoom as CheckInIcon,
    ExitToApp as CheckOutIcon,
    Cancel as CancelIcon,
    PersonOff as NoShowIcon,
} from '@mui/icons-material';
import { ReservationStatus } from '@hms/shared';

export interface ReservationStatusOption {
    value: ReservationStatus;
    label: string;
    color: string; // hex color for UI
    icon: string;
    chipColor: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
}

/**
 * Reservation Status Options
 * Display in Status Cards and Status Filter
 */
export const RESERVATION_STATUS_OPTIONS: ReservationStatusOption[] = [
    {
        value: ReservationStatus.PENDING,
        label: 'รอยืนยัน',
        color: '#f59e0b', // amber
        icon: 'Schedule',
        chipColor: 'warning',
    },
    {
        value: ReservationStatus.CONFIRMED,
        label: 'ยืนยันแล้ว',
        color: '#10b981', // green
        icon: 'CheckCircle',
        chipColor: 'success',
    },
    {
        value: ReservationStatus.CHECKED_IN,
        label: 'เช็คอินแล้ว',
        color: '#3b82f6', // blue
        icon: 'CheckIn',
        chipColor: 'info',
    },
    {
        value: ReservationStatus.CHECKED_OUT,
        label: 'เช็คเอาต์แล้ว',
        color: '#6b7280', // gray
        icon: 'CheckOut',
        chipColor: 'default',
    },
    {
        value: ReservationStatus.CANCELLED,
        label: 'ยกเลิกแล้ว',
        color: '#ef4444', // red
        icon: 'Cancel',
        chipColor: 'error',
    },
    {
        value: ReservationStatus.NO_SHOW,
        label: 'ไม่มาตามนัด',
        color: '#dc2626', // dark red
        icon: 'PersonOff',
        chipColor: 'error',
    },
];

/**
 * Get Status Icon with color
 */
export function getReservationStatusIcon(status: ReservationStatus | string): React.ReactNode {
    const statusOpt = RESERVATION_STATUS_OPTIONS.find(o => o.value === status);
    const colorHex = statusOpt ? statusOpt.color : undefined;

    const nodeFor = (name: string) => {
        switch (name) {
            case 'Schedule':
                return <ScheduleIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'CheckCircle':
                return <CheckCircleIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'CheckIn':
                return <CheckInIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'CheckOut':
                return <CheckOutIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'Cancel':
                return <CancelIcon sx={colorHex ? { color: colorHex } : undefined} />;
            case 'NoShow':
                return <NoShowIcon sx={colorHex ? { color: colorHex } : undefined} />;
            default:
                return <ScheduleIcon sx={colorHex ? { color: colorHex } : undefined} />;
        }
    };

    if (statusOpt) {
        return nodeFor(statusOpt.icon);
    }

    return nodeFor(status);
}

/**
 * Get Status Text (Thai)
 */
export function getReservationStatusText(status: ReservationStatus | string): string {
    const opt = RESERVATION_STATUS_OPTIONS.find(o => o.value === (status as ReservationStatus));
    return opt ? opt.label : status;
}

/**
 * Get Status Color (Hex)
 */
export function getReservationStatusColor(status: ReservationStatus | string): string {
    const opt = RESERVATION_STATUS_OPTIONS.find(o => o.value === (status as ReservationStatus));
    return opt ? opt.color : '#757575';
}

/**
 * Get MUI Chip Color
 */
export function getReservationStatusChipColor(
    status: ReservationStatus | string
): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' {
    const opt = RESERVATION_STATUS_OPTIONS.find(o => o.value === (status as ReservationStatus));
    return opt ? opt.chipColor : 'default';
}

/**
 * Get available actions based on status
 */
export function getAvailableActions(status: ReservationStatus): string[] {
    switch (status) {
        case ReservationStatus.PENDING:
            return ['confirm', 'edit', 'cancel'];
        case ReservationStatus.CONFIRMED:
            return ['checkin', 'edit', 'cancel'];
        case ReservationStatus.CHECKED_IN:
            return ['checkout', 'view'];
        case ReservationStatus.CHECKED_OUT:
            return ['view'];
        case ReservationStatus.CANCELLED:
            return ['view'];
        case ReservationStatus.NO_SHOW:
            return ['view'];
        default:
            return ['view'];
    }
}

export default {
    RESERVATION_STATUS_OPTIONS,
    getReservationStatusIcon,
    getReservationStatusText,
    getReservationStatusColor,
    getReservationStatusChipColor,
    getAvailableActions,
};
