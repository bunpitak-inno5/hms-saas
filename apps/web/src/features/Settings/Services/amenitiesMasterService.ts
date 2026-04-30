import ApiService from '@/services/apisService';
import type {
    AmenityMasterResponseDto,
    CreateAmenityMasterDto,
    UpdateAmenityMasterDto,
    AmenityMasterPageOptionsDto,
    PageDto
} from '@hms/shared';

/**
 * AmenitiesMasterService - API service for managing amenities
 * Handles all HTTP requests to the amenities-master endpoints
 */
class AmenitiesMasterService {
    private readonly baseUrl = '/amenities-master';

    /**
     * Get all amenities with pagination and filters
     */
    async getAll(params?: Omit<AmenityMasterPageOptionsDto, 'skip'>): Promise<PageDto<AmenityMasterResponseDto>> {
        const response = await ApiService.get<PageDto<AmenityMasterResponseDto>>(this.baseUrl, { params });
        return response.data;
    }

    /**
     * Get amenities by hotel ID
     */
    async getByHotel(hotelId: string): Promise<AmenityMasterResponseDto[]> {
        const response = await ApiService.get<AmenityMasterResponseDto[]>(`${this.baseUrl}/hotel/${hotelId}`);
        return response.data;
    }

    /**
     * Get a single amenity by ID
     */
    async getById(id: string): Promise<AmenityMasterResponseDto> {
        const response = await ApiService.get<AmenityMasterResponseDto>(`${this.baseUrl}/${id}`);
        return response.data;
    }

    /**
     * Get amenity by code
     */
    async getByCode(code: string): Promise<AmenityMasterResponseDto> {
        const response = await ApiService.get<AmenityMasterResponseDto>(`${this.baseUrl}/code/${code}`);
        return response.data;
    }

    /**
     * Create a new amenity
     */
    async create(data: CreateAmenityMasterDto): Promise<AmenityMasterResponseDto> {
        const response = await ApiService.post<AmenityMasterResponseDto>(this.baseUrl, data);
        return response.data;
    }

    /**
     * Update an existing amenity
     */
    async update(id: string, data: UpdateAmenityMasterDto): Promise<AmenityMasterResponseDto> {
        const response = await ApiService.patch<AmenityMasterResponseDto>(`${this.baseUrl}/${id}`, data);
        return response.data;
    }

    /**
     * Delete an amenity
     */
    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.baseUrl}/${id}`);
    }
}

export const amenitiesMasterService = new AmenitiesMasterService();
