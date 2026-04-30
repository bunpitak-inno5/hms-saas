import ApiService from '@/services/apisService';
import type { CreateUserDto, UpdateUserDto, UserResponseDto, ChangePasswordDto, ResetPasswordDto, UserPageOptionsDto, PageDto } from '@hms/shared';

class UsersService {
    private readonly baseUrl = '/users';

    /**
     * Get all users
     */
    async getAll(params?: Omit<UserPageOptionsDto, 'skip'>): Promise<PageDto<UserResponseDto>> {
        const response = await ApiService.get<PageDto<UserResponseDto>>(this.baseUrl, { params });
        return response.data;
    }

    /**
     * Get user by ID
     */
    async getById(id: string): Promise<UserResponseDto> {
        const response = await ApiService.get<UserResponseDto>(`${this.baseUrl}/${id}`);
        return response.data;
    }

    /**
     * Get user by email
     */
    async getByEmail(email: string): Promise<UserResponseDto> {
        const response = await ApiService.get<UserResponseDto>(`${this.baseUrl}/email/${email}`);
        return response.data;
    }

    /**
     * Create new user
     */
    async create(data: CreateUserDto): Promise<UserResponseDto> {
        const response = await ApiService.post<UserResponseDto>(this.baseUrl, data);
        return response.data;
    }

    /**
     * Update user
     */
    async update(id: string, data: UpdateUserDto): Promise<UserResponseDto> {
        const response = await ApiService.patch<UserResponseDto>(`${this.baseUrl}/${id}`, data);
        return response.data;
    }

    /**
     * Delete user
     */
    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.baseUrl}/${id}`);
    }

    /**
     * Change user password (requires old password)
     */
    async changePassword(id: string, data: ChangePasswordDto): Promise<{ message: string; }> {
        const response = await ApiService.post<{ message: string; }>(`${this.baseUrl}/${id}/change-password`, data);
        return response.data;
    }

    /**
     * Reset user password (admin only, no old password required)
     */
    async resetPassword(id: string, data: ResetPasswordDto): Promise<{ message: string; }> {
        const response = await ApiService.post<{ message: string; }>(`${this.baseUrl}/${id}/reset-password`, data);
        return response.data;
    }
}

export const usersService = new UsersService();
