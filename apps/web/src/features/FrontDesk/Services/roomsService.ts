import type {
    CreateRoomDto,
    UpdateRoomDto,
    RoomResponseDto,
} from '@hms/shared';
import type { RoomListResponse, RoomQueryParams } from '@hms/shared';
import ApiService from '../../../services/apisService';

/**
 * RoomsService
 * Pure API client for room-related HTTP requests
 * No business logic, no state management
 */
class RoomsService {
    private readonly basePath = '/rooms';

    /**
     * Get all rooms with optional filters
     */
    async getAll(params?: RoomQueryParams): Promise<RoomListResponse> {
        const response = await ApiService.get<RoomListResponse>(this.basePath, { params });

        // API returns paginated response
        return {
            data: response.data.data,
            total: response.data.total,
            page: response.data.page,
            limit: response.data.limit,
            totalPages: response.data.totalPages,
        };
    }

    /**
     * Get room by ID
     */
    async getById(id: string): Promise<RoomResponseDto> {
        const response = await ApiService.get<RoomResponseDto>(`${this.basePath}/${id}`);
        return response.data;
    }

    /**
     * Get rooms by hotel ID
     */
    async getByHotel(hotelId: string): Promise<RoomResponseDto[]> {
        const response = await ApiService.get<RoomListResponse>(`${this.basePath}/hotel/${hotelId}`);

        if (response?.data && Array.isArray(response.data.data)) {
            return response.data.data;
        } else if (Array.isArray(response?.data)) {
            return response.data as RoomResponseDto[];
        }
        return [];
    }

    /**
     * Get rooms by status
     */
    async getByStatus(status: string): Promise<RoomResponseDto[]> {
        const response = await ApiService.get<RoomListResponse>(`${this.basePath}/status/${status}`);

        if (response.data && Array.isArray(response.data.data)) {
            return response.data.data;
        } else if (Array.isArray(response.data)) {
            return response.data as RoomResponseDto[];
        }
        return [];
    }

    /**
     * Get rooms by floor
     */
    async getByFloor(hotelId: string, floor: number): Promise<RoomResponseDto[]> {
        const response = await ApiService.get<RoomListResponse>(`${this.basePath}/hotel/${hotelId}/floor/${floor}`);

        if (response.data && Array.isArray(response.data.data)) {
            return response.data.data;
        } else if (Array.isArray(response.data)) {
            return response.data as RoomResponseDto[];
        }
        return [];
    }

    /**
     * Create new room
     */
    async create(data: CreateRoomDto): Promise<RoomResponseDto> {
        const response = await ApiService.post<RoomResponseDto>(this.basePath, data);
        return response.data;
    }

    /**
     * Update room
     */
    async update(id: string, data: UpdateRoomDto): Promise<RoomResponseDto> {
        const response = await ApiService.patch<RoomResponseDto>(`${this.basePath}/${id}`, data);
        return response.data;
    }

    /**
     * Delete room
     */
    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.basePath}/${id}`);
    }

    /**
     * Update room status
     */
    async updateStatus(id: string, status: string, cleanStatus: string): Promise<RoomResponseDto> {
        const updateData: { status: string; cleanStatus?: string; } = { status };

        // Only include cleanStatus if it's not empty
        if (cleanStatus && cleanStatus !== '') {
            updateData.cleanStatus = cleanStatus;
        }

        const response = await ApiService.patch<RoomResponseDto>(`${this.basePath}/${id}`, updateData);
        return response.data;
    }

    /**
     * Update room clean status
     */
    async updateCleanStatus(id: string, cleanStatus: string): Promise<RoomResponseDto> {
        const response = await ApiService.patch<RoomResponseDto>(`${this.basePath}/${id}`, {
            cleanStatus
        });
        return response.data;
    }
}

export const roomsService = new RoomsService();