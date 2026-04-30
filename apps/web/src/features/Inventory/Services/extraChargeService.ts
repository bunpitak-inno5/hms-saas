import ApiService from '@/services/apisService';
import type { ExtraChargeDto, CreateExtraChargeDto } from '@hms/shared';

/**
 * ExtraChargeService - API service for managing extra charges
 */
class ExtraChargeService {
    private readonly baseUrl = '/extra-charges';

    /**
     * Get extra charges by room ID
     */
    async getByRoom(roomId: string): Promise<ExtraChargeDto[]> {
        const response = await ApiService.get<ExtraChargeDto[]>(`${this.baseUrl}/room/${roomId}`);
        return response.data;
    }

    /**
     * Create a new extra charge
     */
    async create(data: CreateExtraChargeDto): Promise<ExtraChargeDto> {
        const response = await ApiService.post<ExtraChargeDto>(this.baseUrl, data);
        return response.data;
    }

    /**
     * Delete an extra charge
     */
    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.baseUrl}/${id}`);
    }
}

export const extraChargeService = new ExtraChargeService();
