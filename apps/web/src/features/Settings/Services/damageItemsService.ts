import ApiService from '@/services/apisService';
import type {
    DamageItemMasterResponseDto,
    CreateDamageItemMasterDto,
    UpdateDamageItemMasterDto,
    PageDto,
    DamageItemMasterPageOptionsDto
} from '@hms/shared';

/**
 * DamageItemsService - Service for managing damage items (DamageItemMaster)
 */
class DamageItemsService {
    private baseUrl = '/damage-items-master';

    /**
     * Get all damage items with pagination and filters
     */
    async getAll(params?: Partial<DamageItemMasterPageOptionsDto>): Promise<PageDto<DamageItemMasterResponseDto>> {
        const response = await ApiService.get<PageDto<DamageItemMasterResponseDto>>(this.baseUrl, { params });
        return response.data;
    }

    /**
     * Get a single damage item by ID
     */
    async getById(id: string) {
        const response = await ApiService.get<DamageItemMasterResponseDto>(`${this.baseUrl}/${id}`);
        return response.data;
    }

    /**
     * Create a new damage item
     */
    async create(data: CreateDamageItemMasterDto) {
        const response = await ApiService.post<DamageItemMasterResponseDto>(this.baseUrl, data);
        return response.data;
    }

    /**
     * Update an existing damage item
     */
    async update(id: string, data: UpdateDamageItemMasterDto) {
        const response = await ApiService.patch<DamageItemMasterResponseDto>(`${this.baseUrl}/${id}`, data);
        return response.data;
    }

    /**
     * Delete a damage item
     */
    async delete(id: string) {
        const response = await ApiService.delete(`${this.baseUrl}/${id}`);
        return response.data;
    }
}

export const damageItemsService = new DamageItemsService();
