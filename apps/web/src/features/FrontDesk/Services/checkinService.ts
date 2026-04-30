import ApiService from '@/services/apisService';
import type { CreateCheckinDto, CheckinResponseDto, UpdateCheckinDto } from '@hms/shared';


export const checkinService = {
  /**
   * Create a new check-in
   */
  async create(data: CreateCheckinDto): Promise<CheckinResponseDto> {
    const response = await ApiService.post<CheckinResponseDto>('/checkins', data);
    return response.data;
  },


  async update(id: string, data: UpdateCheckinDto): Promise<CheckinResponseDto> {
    const response = await ApiService.patch<CheckinResponseDto>(`/checkins/${id}`, data);
    return response.data;
  },

  async cancel(id: string): Promise<{ message: string; }> {
    const response = await ApiService.patch<{ message: string; }>(`/checkins/cancel/${id}`);
    return response.data;
  },


  /**
   * Fetch check-ins (paginated)
   */
  async list(params?: { page?: number; limit?: number; }) {
    const response = await ApiService.get('/checkins', { params });
    return response.data;
  },

  /**
   * Get single check-in by ID
   */
  async get(id: string): Promise<CheckinResponseDto> {
    const response = await ApiService.get<CheckinResponseDto>(`/checkins/${id}`);
    return response.data;
  },


  async getByGuestId(guestId: string): Promise<CheckinResponseDto> {
    const response = await ApiService.get<CheckinResponseDto>(`/checkins/guest/${guestId}`);
    return response.data;
  }

};