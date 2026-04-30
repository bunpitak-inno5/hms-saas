import ApiService from '@/services/apisService';
import {
    CreateRoomInspectionDto,
    CompleteRoomInspectionDto,
    RoomInspectionResponseDto,
    DamageItemDto,
    MinibarItemDto,
} from '@hms/shared';

export type { DamageItemDto, MinibarItemDto, RoomInspectionResponseDto };

/**
 * Inspection Service - handles API calls only
 */
class InspectionService {
    private baseUrl = '/room-inspections';

    /**
     * Create room inspection in database
     */
    async createInspection(data: CreateRoomInspectionDto): Promise<RoomInspectionResponseDto> {
        const response = await ApiService.post<RoomInspectionResponseDto>(this.baseUrl, data);
        return response.data;
    }

    /**
     * Get inspection details from backend
     */
    async getInspection(inspectionId: string): Promise<RoomInspectionResponseDto> {
        const response = await ApiService.get<RoomInspectionResponseDto>(`${this.baseUrl}/${inspectionId}`);
        return response.data;
    }

    /**
     * Complete inspection and send results to backend
     */
    async completeInspection(
        inspectionId: string,
        data: CompleteRoomInspectionDto
    ): Promise<RoomInspectionResponseDto> {
        const response = await ApiService.patch<RoomInspectionResponseDto>(
            `${this.baseUrl}/${inspectionId}/complete`,
            data
        );
        return response.data;
    }
}

export const inspectionService = new InspectionService();
