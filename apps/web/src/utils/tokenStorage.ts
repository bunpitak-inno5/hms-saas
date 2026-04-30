const ACCESS_TOKEN_KEY = 'hms_access_token';
const REFRESH_TOKEN_KEY = 'hms_refresh_token';
const USER_KEY = 'hms_user';
const HOTEL_KEY = 'hms_hotel';

import type { User, HotelResponseDto } from '@hms/shared';

export const tokenStorage = {
    // Access Token
    getAccessToken(): string | null {
        return localStorage.getItem(ACCESS_TOKEN_KEY);
    },

    setAccessToken(token: string): void {
        localStorage.setItem(ACCESS_TOKEN_KEY, token);
    },

    removeAccessToken(): void {
        localStorage.removeItem(ACCESS_TOKEN_KEY);
    },

    // Refresh Token
    getRefreshToken(): string | null {
        return localStorage.getItem(REFRESH_TOKEN_KEY);
    },

    setRefreshToken(token: string): void {
        localStorage.setItem(REFRESH_TOKEN_KEY, token);
    },

    removeRefreshToken(): void {
        localStorage.removeItem(REFRESH_TOKEN_KEY);
    },

    // User Data
    getUser(): User | null {
        const userStr = localStorage.getItem(USER_KEY);
        if (!userStr) return null;
        try {
            return JSON.parse(userStr) as User;
        } catch {
            return null;
        }
    },

    setUser(user: User): void {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    },

    removeUser(): void {
        localStorage.removeItem(USER_KEY);
    },

    // Hotel Data
    getHotel(): HotelResponseDto | null {
        const hotelStr = localStorage.getItem(HOTEL_KEY);
        if (!hotelStr) return null;
        try {
            return JSON.parse(hotelStr) as HotelResponseDto;
        } catch {
            return null;
        }
    },

    setHotel(hotel: HotelResponseDto): void {
        localStorage.setItem(HOTEL_KEY, JSON.stringify(hotel));
    },

    removeHotel(): void {
        localStorage.removeItem(HOTEL_KEY);
    },

    // Clear all auth data
    clearAll(): void {
        this.removeAccessToken();
        this.removeRefreshToken();
        this.removeUser();
        this.removeHotel();
    },
};
