import ApiService from '@/services/apisService';
import type { RoomTransferResponseDto, CreateRoomTransferDto, RoomTransferPageOptionsDto, PageDto } from '@hms/shared';

class RoomTransferService {
    private basePath = '/room-transfers';

    async getAll(params?: Omit<RoomTransferPageOptionsDto, 'skip'>): Promise<PageDto<RoomTransferResponseDto>> {
        const response = await ApiService.get<PageDto<RoomTransferResponseDto>>(this.basePath, { params });
        return response.data;
    }

    async getStats(startDate?: string, endDate?: string): Promise<{ pending: number; completed: number; rejected: number; }> {
        const params: Record<string, string> = {};
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
        const response = await ApiService.get<{ pending: number; completed: number; rejected: number; }>(`${this.basePath}/stats`, { params });
        return response.data;
    }

    async getById(id: string): Promise<RoomTransferResponseDto> {
        const response = await ApiService.get<RoomTransferResponseDto>(`${this.basePath}/${id}`);
        return response.data;
    }

    async create(data: CreateRoomTransferDto): Promise<RoomTransferResponseDto> {
        const response = await ApiService.post<RoomTransferResponseDto>(this.basePath, data);
        return response.data;
    }

    async approve(id: string): Promise<RoomTransferResponseDto> {
        const response = await ApiService.patch<RoomTransferResponseDto>(`${this.basePath}/${id}/approve`);
        return response.data;
    }

    async reject(id: string): Promise<RoomTransferResponseDto> {
        const response = await ApiService.patch<RoomTransferResponseDto>(`${this.basePath}/${id}/reject`);
        return response.data;
    }

    async update(id: string, data: Partial<CreateRoomTransferDto>): Promise<RoomTransferResponseDto> {
        const response = await ApiService.patch<RoomTransferResponseDto>(`${this.basePath}/${id}`, data);
        return response.data;
    }

    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.basePath}/${id}`);
    }
}

export default new RoomTransferService();
