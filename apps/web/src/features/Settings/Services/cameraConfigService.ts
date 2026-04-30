import type { CameraConfigResponseDto, UpsertCameraConfigDto } from '@hms/shared';
import { CameraType } from '@hms/shared';
import ApiService from '@/services/apisService';

class CameraConfigService {
    private readonly basePath = '/camera/configs';

    async getAll(): Promise<CameraConfigResponseDto[]> {
        const response = await ApiService.get<CameraConfigResponseDto[]>(this.basePath);
        return response.data;
    }

    async getByType(type: CameraType): Promise<CameraConfigResponseDto | null> {
        try {
            const response = await ApiService.get<CameraConfigResponseDto>(`${this.basePath}/${type}`);
            return response.data;
        } catch {
            return null;
        }
    }

    async upsert(type: CameraType, data: Omit<UpsertCameraConfigDto, 'cameraType'>): Promise<CameraConfigResponseDto> {
        const response = await ApiService.put<CameraConfigResponseDto>(`${this.basePath}/${type}`, data);
        return response.data;
    }
}

const cameraConfigService = new CameraConfigService();
export default cameraConfigService;
