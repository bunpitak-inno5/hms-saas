import ApiService from './apisService';

export interface CreateOrderDto {
    roomId: string;
    checkinId?: string;
    isCheckout?: boolean;
    items: Array<{
        productId?: string;
        name?: string;
        quantity: number;
        price?: number;
    }>;
    notes?: string;
}

export interface OrderItem {
    id: string;
    productId?: string;
    name: string;
    price: number;
    quantity: number;
    total: number;
    product?: {
        name: string;
        price: number;
    };
}

export interface Order {
    id: string;
    hotelId: string;
    roomId: string;
    checkinId?: string;
    status: 'PENDING' | 'PAID' | 'CANCELLED';
    totalAmount: number;
    items: OrderItem[];
    createdAt: string;
    updatedAt: string;
}

export const ordersService = {
    async createOrder(data: CreateOrderDto): Promise<Order> {
        const response = await ApiService.post<Order>('/orders', data);
        return response.data;
    },

    async getUnpaidOrders(roomId: string): Promise<Order[]> {
        const response = await ApiService.get<Order[]>(`/orders/room/${roomId}/unpaid`);
        return response.data;
    },

    async deleteOrderItem(orderId: string, itemId: string): Promise<void> {
        await ApiService.delete(`/orders/${orderId}/items/${itemId}`);
    },

    async deleteOrderItemWithoutOrder(itemId: string): Promise<void> {
        await ApiService.delete(`/orders/${itemId}`);
    }
};

export default ordersService;
