import { makeAutoObservable } from 'mobx';
import ApiService from '@/services/apisService';
import { tokenStorage } from '@/utils/tokenStorage';
import type { HotelResponseDto, User, UserRole } from '@hms/shared';
// import { Role } from '@hms/shared';

interface LoginRequest {
    email: string;
    password: string;
}

interface AuthResponse {
    accessToken: string;
    refreshToken: string;
    user: User;
}

class AuthService {
    user: User | null = null;
    isLoading = false;
    isInitialized = false;

    constructor() {
        makeAutoObservable(this);
        this.initializeAuth();
    }

    private initializeAuth() {
        const storedUser = tokenStorage.getUser();
        const hasToken = tokenStorage.getAccessToken();

        if (storedUser && hasToken) {
            this.user = storedUser;
        }

        this.isInitialized = true;
    }

    async login(email: string, password: string): Promise<void> {
        this.isLoading = true;
        try {
            const credentials: LoginRequest = { email, password };
            const response = await ApiService.post<AuthResponse>('/auth/login', credentials);
            const hotel = await ApiService.get<HotelResponseDto>(`/hotels/${response.data.user.hotelId}`);
            const { accessToken, refreshToken, user } = response.data;

            // Store tokens and user data
            tokenStorage.setAccessToken(accessToken);
            tokenStorage.setRefreshToken(refreshToken);
            tokenStorage.setUser(user);
            tokenStorage.setHotel(hotel.data);

            this.user = user;
        } catch (error) {
            console.error('Login failed:', error);
            this.clearAuth();
            throw error;
        } finally {
            this.isLoading = false;
        }
    }

    logout() {
        this.clearAuth();
    }

    private clearAuth() {
        this.user = null;
        tokenStorage.clearAll();
        delete ApiService.defaults.headers.common['Authorization'];
    }

    get isAuthenticated(): boolean {
        return !!this.user && !!tokenStorage.getAccessToken();
    }

    get userName(): string {
        return this.user?.name || '';
    }

    getCurrentUser(): User | null {
        return tokenStorage.getUser();
    }

    hasAnyRole(roles: UserRole[]): boolean {
        const user = this.getCurrentUser();
        if (!user || !user.roleCode) {
            return false;
        }
        return roles.includes(user.roleCode as UserRole);
    }


    // get userRole(): Role | null {
    //     return this.user?.roleId || null;
    // }

    // get userName(): string {
    //     return this.user?.firstName || '';
    // }

    // hasRole(role: Role): boolean {
    //     return this.user?.roleId === role;
    // }

    // hasAnyRole(roles: Role[]): boolean {
    //     return this.user ? roles.includes(this.user.roleId) : false;
    // }

    // isAdmin(): boolean {
    //     return this.hasRole(Role.ADMIN);
    // }

    // isManager(): boolean {
    //     return this.hasRole(Role.MANAGER);
    // }

    // isReceptionist(): boolean {
    //     return this.hasRole(Role.RECEPTIONIST);
    // }

    // isHousekeeper(): boolean {
    //     return this.hasRole(Role.HOUSEKEEPER);
    // }

    // isMaintenance(): boolean {
    //     return this.hasRole(Role.MAINTENANCE);
    // }
}

const authService = new AuthService();
export default authService;
