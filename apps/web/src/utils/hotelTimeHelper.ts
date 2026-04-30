import { tokenStorage } from './tokenStorage';

/**
 * Helper functions for applying hotel check-in/check-out times from localStorage
 */

/**
 * Apply hotel's default check-in time to a date
 * @param date - The date to apply the time to
 * @returns The date with applied check-in time
 */
export function applyHotelCheckinTime(date: Date): Date {
    const hotel = tokenStorage.getHotel();
    const checkinTime = hotel?.checkinTime || '14:00:00';
    const [hours, minutes] = checkinTime.split(':').map(Number);
    date.setHours(hours, minutes, 0, 0);
    return date;
}

/**
 * Apply hotel's default check-out time to a date
 * @param date - The date to apply the time to
 * @returns The date with applied check-out time
 */
export function applyHotelCheckoutTime(date: Date): Date {
    const hotel = tokenStorage.getHotel();
    const checkoutTime = hotel?.checkoutTime || '12:00:00';
    const [hours, minutes] = checkoutTime.split(':').map(Number);
    date.setHours(hours, minutes, 0, 0);
    return date;
}

/**
 * Get hotel's check-in time as string
 * @returns Time string in format 'HH:MM:SS'
 */
export function getHotelCheckinTime(): string {
    const hotel = tokenStorage.getHotel();
    return hotel?.checkinTime || '14:00:00';
}

/**
 * Get hotel's check-out time as string
 * @returns Time string in format 'HH:MM:SS'
 */
export function getHotelCheckoutTime(): string {
    const hotel = tokenStorage.getHotel();
    return hotel?.checkoutTime || '12:00:00';
}
