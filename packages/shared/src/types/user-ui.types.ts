import { UserStatus } from '../enums/auth.enum';

// UI-specific types and helpers for User management

// User status labels for UI (Thai)
export const USER_STATUS_LABELS: Record<UserStatus, string> = {
    [UserStatus.ACTIVE]: 'ใช้งาน',
    [UserStatus.INACTIVE]: 'ไม่ใช้งาน',
    [UserStatus.SUSPENDED]: 'ระงับ'
};

// User status colors for MUI Chip
export const USER_STATUS_COLORS: Record<UserStatus, 'success' | 'default' | 'error'> = {
    [UserStatus.ACTIVE]: 'success',
    [UserStatus.INACTIVE]: 'default',
    [UserStatus.SUSPENDED]: 'error'
};
