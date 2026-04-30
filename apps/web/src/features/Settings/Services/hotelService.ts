import type {
    CreateHotelDto,
    UpdateHotelDto,
    HotelResponseDto,
    PaginationResponse,
    HotelQueryParams,
} from '@hms/shared';
import ApiService from '@/services/apisService';

/**
 * HotelService - API calls for hotel management
 * Located in Settings feature as hotels are managed in settings
 */
class HotelService {
    private readonly basePath = '/hotels';

    /**
     * Get all hotels with optional filters
     */
    async getAll(params?: HotelQueryParams): Promise<PaginationResponse<HotelResponseDto>> {
        const response = await ApiService.get<PaginationResponse<HotelResponseDto>>(this.basePath, { params });
        return response.data;
    }

    /**
     * Get all hotels (non-paginated)
     */
    async getAllNonPaginated(params?: Omit<HotelQueryParams, 'page' | 'limit'>): Promise<HotelResponseDto[]> {
        const response = await ApiService.get<HotelResponseDto[]>(`${this.basePath}/list`, { params });
        return response.data;
    }

    /**
     * Get hotel by ID
     */
    async getById(id: string): Promise<HotelResponseDto> {
        const response = await ApiService.get<HotelResponseDto>(`${this.basePath}/${id}`);
        return response.data;
    }

    /**
     * Alias for getById (backward compatibility)
     */
    async getHotel(id: string): Promise<HotelResponseDto> {
        return this.getById(id);
    }

    /**
     * Get hotel by code
     */
    async getByCode(code: string): Promise<HotelResponseDto> {
        const response = await ApiService.get<HotelResponseDto>(`${this.basePath}/code/${code}`);
        return response.data;
    }

    /**
     * Get active hotels only
     */
    async getActiveHotels(): Promise<HotelResponseDto[]> {
        const response = await ApiService.get<HotelResponseDto[]>(`${this.basePath}/active`);
        return response.data;
    }

    /**
     * Create new hotel
     */
    async create(data: CreateHotelDto): Promise<HotelResponseDto> {
        const response = await ApiService.post<HotelResponseDto>(this.basePath, data);
        return response.data;
    }

    /**
     * Update hotel
     */
    async update(id: string, data: UpdateHotelDto): Promise<HotelResponseDto> {
        const response = await ApiService.patch<HotelResponseDto>(`${this.basePath}/${id}`, data);
        return response.data;
    }

    /**
     * Alias for update (backward compatibility)
     */
    async updateHotel(id: string, data: UpdateHotelDto): Promise<HotelResponseDto> {
        return this.update(id, data);
    }

    /**
     * Delete hotel
     */
    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.basePath}/${id}`);
    }

}

const hotelService = new HotelService();
export default hotelService;
export { hotelService };

