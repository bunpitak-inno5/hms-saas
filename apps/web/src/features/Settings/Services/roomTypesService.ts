import ApiService from '@/services/apisService';
import type { RoomTypeResponseDto, CreateRoomTypeDto, UpdateRoomTypeDto, PageDto, RoomTypePageOptionsDto } from '@hms/shared';

class RoomTypesService {
    private readonly basePath = '/room-types';

    async getAll(params?: Omit<RoomTypePageOptionsDto, 'skip'>): Promise<PageDto<RoomTypeResponseDto>> {
        const response = await ApiService.get<PageDto<RoomTypeResponseDto>>(this.basePath, { params });
        return response.data;
    }

    async getById(id: string): Promise<RoomTypeResponseDto> {
        const response = await ApiService.get<RoomTypeResponseDto>(`${this.basePath}/${id}`);
        return response.data;
    }

    async getByHotel(hotelId: string): Promise<RoomTypeResponseDto[]> {
        const response = await ApiService.get<RoomTypeResponseDto[]>(`${this.basePath}/hotel/${hotelId}`);
        return response.data;
    }

    async getByCode(code: string): Promise<RoomTypeResponseDto> {
        const response = await ApiService.get<RoomTypeResponseDto>(`${this.basePath}/code/${code}`);
        return response.data;
    }

    async create(data: CreateRoomTypeDto): Promise<RoomTypeResponseDto> {
        const response = await ApiService.post<RoomTypeResponseDto>(this.basePath, data);
        return response.data;
    }

    async update(id: string, data: UpdateRoomTypeDto): Promise<RoomTypeResponseDto> {
        const response = await ApiService.patch<RoomTypeResponseDto>(`${this.basePath}/${id}`, data);
        return response.data;
    }

    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.basePath}/${id}`);
    }
}

export const roomTypesService = new RoomTypesService();
