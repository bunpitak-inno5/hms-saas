import ApiService from '@/services/apisService';
import type { PageOptionsDto, PageDto, VendorDto, CreateVendorDto, UpdateVendorDto } from '@hms/shared';

// Re-export types for convenience
export type { VendorDto as Vendor, CreateVendorDto, UpdateVendorDto } from '@hms/shared';

class VendorService {
    private readonly baseUrl = '/vendors';

    async getVendors(params: PageOptionsDto): Promise<PageDto<VendorDto>> {
        const response = await ApiService.get<PageDto<VendorDto>>(this.baseUrl, { params });
        return response.data;
    }

    async getAll(): Promise<VendorDto[]> {
        const response = await ApiService.get<VendorDto[]>(`${this.baseUrl}/all`);
        return response.data;
    }

    async getById(id: string): Promise<VendorDto> {
        const response = await ApiService.get<VendorDto>(`${this.baseUrl}/${id}`);
        return response.data;
    }

    async create(data: CreateVendorDto): Promise<VendorDto> {
        const response = await ApiService.post<VendorDto>(this.baseUrl, data);
        return response.data;
    }

    async update(id: string, data: UpdateVendorDto): Promise<VendorDto> {
        const response = await ApiService.put<VendorDto>(`${this.baseUrl}/${id}`, data);
        return response.data;
    }

    async delete(id: string): Promise<void> {
        await ApiService.delete(`${this.baseUrl}/${id}`);
    }
}

export const vendorService = new VendorService();
