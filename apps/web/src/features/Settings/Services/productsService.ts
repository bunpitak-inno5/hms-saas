import ApiService from '@/services/apisService';
import type {
    CreateProductDto,
    UpdateProductDto,
    ProductResponseDto,
    ProductPageOptionsDto,
    PageDto
} from '@hms/shared';

/**
 * ProductsService - API service for managing products
 * Handles all HTTP requests to the products endpoints
 */
class ProductsService {
    private baseUrl = '/products';

    /**
     * Get all products with pagination and filters
     */
    async getAll(params?: Omit<ProductPageOptionsDto, 'skip'>): Promise<PageDto<ProductResponseDto>> {
        const response = await ApiService.get<PageDto<ProductResponseDto>>(this.baseUrl, { params });
        return response.data;
    }

    async getAllProducts(params?: Omit<ProductPageOptionsDto, 'skip'>): Promise<PageDto<ProductResponseDto>> {
        const response = await ApiService.get<PageDto<ProductResponseDto>>(this.baseUrl, { params });
        return response.data;
    }

    /**
     * Get a single product by ID
     */
    async getById(id: string) {
        const response = await ApiService.get<ProductResponseDto>(`${this.baseUrl}/${id}`);
        return response.data;
    }

    /**
     * Get products by hotel ID
     */
    async getByHotel(hotelId: string) {
        // Use getAll with hotelId param
        const response = await this.getAll({ hotelId, take: 1000, isAll: false });
        return response.data;
    }

    /**
     * Get products by type
     */
    async getByType(type: string) {
        // Use getAll with type param
        const response = await this.getAll({ type, take: 1000, isAll: false });
        return response.data;
    }

    /**
     * Get product by code
     */
    async getByCode(code: string) {
        const response = await ApiService.get<ProductResponseDto>(`${this.baseUrl}/code/${code}`);
        return response.data;
    }

    /**
     * Create a new product
     */
    async create(data: CreateProductDto) {
        const response = await ApiService.post<ProductResponseDto>(this.baseUrl, data);
        return response.data;
    }

    /**
     * Update an existing product
     */
    async update(id: string, data: UpdateProductDto) {
        const response = await ApiService.patch<ProductResponseDto>(`${this.baseUrl}/${id}`, data);
        return response.data;
    }

    /**
     * Delete a product
     */
    async delete(id: string) {
        const response = await ApiService.delete(`${this.baseUrl}/${id}`);
        return response.data;
    }
}

export const productsService = new ProductsService();
