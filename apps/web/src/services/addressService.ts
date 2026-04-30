import ApiService from "./apisService";

export interface AddressSearchResult {
    address?: string; // Street/House No.
    subDistrict: string;
    district: string;
    province: string;
    zipCode: number;
    fullAddress: string;
}

export interface Province {
    id: number;
    nameTh: string;
    nameEn: string;
}

export interface District {
    id: number;
    nameTh: string;
    nameEn: string;
    provinceId: number;
}

export interface SubDistrict {
    id: number;
    nameTh: string;
    nameEn: string;
    zipCode: number;
    districtId: number;
}

class AddressService {
    private readonly basePath = '/address';

    async search(query: string): Promise<AddressSearchResult[]> {
        const response = await ApiService.get<AddressSearchResult[]>(`${this.basePath}/search?q=${query}`);
        return response.data;
    }

    async getProvinces(): Promise<Province[]> {
        const response = await ApiService.get<Province[]>(`${this.basePath}/provinces`);
        return response.data;
    }

    async getDistricts(provinceId: number): Promise<District[]> {
        const response = await ApiService.get<District[]>(`${this.basePath}/districts?provinceId=${provinceId}`);
        return response.data;
    }

    async getSubDistricts(districtId: number): Promise<SubDistrict[]> {
        const response = await ApiService.get<SubDistrict[]>(`${this.basePath}/sub-districts?districtId=${districtId}`);
        return response.data;
    }
}

export const addressService = new AddressService();
