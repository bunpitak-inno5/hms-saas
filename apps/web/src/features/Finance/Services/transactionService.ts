import ApiService from '@/services/apisService';
import {
    PageDto,
    TransactionDto as Transaction,
    CreateTransactionDto,
    CreateStockPurchaseDto,
    TransactionSummaryDto as TransactionSummary,
    TransactionType,
    TransactionCategory,
    TransactionPageOptionsDto
} from '@hms/shared';

export { TransactionType, TransactionCategory };
export type { Transaction, CreateTransactionDto, CreateStockPurchaseDto, TransactionSummary };

class TransactionService {
    private baseUrl = '/transactions';

    async getTransactions(params: TransactionPageOptionsDto): Promise<PageDto<Transaction>> {
        const response = await ApiService.get<PageDto<Transaction>>(this.baseUrl, { params });
        return response.data;
    }

    async getAll(): Promise<Transaction[]> {
        const response = await ApiService.get<Transaction[]>(`${this.baseUrl}/all`);
        return response.data;
    }

    async getSummary(startDate: string, endDate: string): Promise<TransactionSummary> {
        const response = await ApiService.get<TransactionSummary>(`${this.baseUrl}/summary`, {
            params: { startDate, endDate }
        });
        return response.data;
    }

    async create(data: CreateTransactionDto): Promise<Transaction> {
        const response = await ApiService.post<Transaction>(this.baseUrl, data);
        return response.data;
    }

    // Deprecated: Use create instead
    async createStockPurchase(data: CreateStockPurchaseDto): Promise<Transaction> {
        // Map CreateStockPurchaseDto to CreateTransactionDto
        const transactionData: CreateTransactionDto = {
            type: TransactionType.EXPENSE,
            category: TransactionCategory.STOCK_PURCHASE,
            amount: data.items.reduce((sum, item) => sum + (item.quantity * item.unitCost), 0),
            transactionDate: data.transactionDate,
            paymentMethod: data.paymentMethod,
            vendorId: data.vendorId,
            notes: data.notes,
            items: data.items.map(item => ({
                productId: item.productId,
                name: 'Stock Purchase Item', // Placeholder name as it wasn't in StockPurchaseDto
                quantity: item.quantity,
                unitPrice: item.unitCost,
                sku: undefined
            }))
        };
        return this.create(transactionData);
    }
}

export const transactionService = new TransactionService();
