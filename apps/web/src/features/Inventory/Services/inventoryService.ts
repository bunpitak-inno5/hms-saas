import ApiService from '@/services/apisService';
import { PageOptionsDto, PageDto, StockMovementDto, AdjustStockDto, StockMovementPageOptionsDto } from '@hms/shared';

class InventoryService {
    private baseUrl = '/stock-movements';

    /**
     * Get all stock movements with filters
     */
    async getAllHistory(pageOptions: Omit<StockMovementPageOptionsDto, 'skip'>): Promise<PageDto<StockMovementDto>> {
        const response = await ApiService.get<PageDto<StockMovementDto>>(this.baseUrl, {
            params: pageOptions
        });
        return response.data;
    }

    /**
     * Get stock history for a product
     */
    async getProductHistory(productId: string, pageOptions: Omit<PageOptionsDto, 'skip'>): Promise<PageDto<StockMovementDto>> {
        const response = await ApiService.get<PageDto<StockMovementDto>>(`${this.baseUrl}/product/${productId}`, {
            params: pageOptions
        });
        return response.data;
    }

    /**
     * Adjust stock manually
     */
    async adjustStock(data: AdjustStockDto): Promise<StockMovementDto> {
        const response = await ApiService.post<StockMovementDto>(`${this.baseUrl}/adjust`, data);
        return response.data;
    }

    /**
     * Get stock movements by reference ID
     */
    async getByReference(referenceId: string, type: string = 'TRANSACTION'): Promise<StockMovementDto[]> {
        const response = await ApiService.get<StockMovementDto[]>(`${this.baseUrl}/reference/${referenceId}`, {
            params: { type }
        });
        return response.data;
    }
}

export const inventoryService = new InventoryService();
