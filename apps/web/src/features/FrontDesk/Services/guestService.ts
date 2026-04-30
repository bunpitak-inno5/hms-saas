import type { CreateGuestDto, UpdateGuestDto, GuestResponseDto, PaginationResponse, GuestQueryParams } from '@hms/shared';
import ApiService from '@/services/apisService';

/**
 * GuestService - API calls for guest management
 * Located in FrontDesk feature as guests are primarily managed during check-in/reservation
 */
class GuestService {
    private readonly basePath = '/guests';

    /**
     * Get all guests with optional filters
     */
    async getAll(params?: GuestQueryParams): Promise<PaginationResponse<GuestResponseDto>> {
        const response = await ApiService.get<PaginationResponse<GuestResponseDto>>(this.basePath, { params });
        return response.data;
    }

    /**
     * Get guest by ID
     */
    async getById(id: string): Promise<GuestResponseDto> {
        const response = await ApiService.get<GuestResponseDto>(`${this.basePath}/${id}`);
        return response.data;
    }

    /**
     * Get guests by hotel ID
     */
    async getByHotel(hotelId: string): Promise<GuestResponseDto[]> {
        const response = await ApiService.get<GuestResponseDto[]>(`${this.basePath}/hotel/${hotelId}`);
        return response.data;
    }

    /**
     * Get guest by email
     */
    async getByEmail(email: string): Promise<GuestResponseDto> {
        const response = await ApiService.get<GuestResponseDto>(`${this.basePath}/email/${email}`);
        return response.data;
    }

    /**
     * Get guest by phone
     */
    async getByPhone(phone: string): Promise<GuestResponseDto> {
        const response = await ApiService.get<GuestResponseDto>(`${this.basePath}/phone/${phone}`);
        return response.data;
    }

    /**
     * Create new guest
     */
    async create(data: CreateGuestDto): Promise<GuestResponseDto> {
        const response = await ApiService.post<GuestResponseDto>(this.basePath, data);
        return response.data;
    }

    /**
     * Update guest
     */
    async update(id: string, data: UpdateGuestDto): Promise<GuestResponseDto> {
        const response = await ApiService.patch<GuestResponseDto>(`${this.basePath}/${id}`, data);
        return response.data;
    }

    /**
     * Delete guest
     */
    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.basePath}/${id}`);
    }
}

export const guestService = new GuestService();
export default guestService;
