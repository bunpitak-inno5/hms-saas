import ApiService from '@/services/apisService';
import type {
    CheckoutResponseDto,
    CreateCheckoutDto,
    UpdateChargesDto,
    ProcessPaymentDto,
    UpdateBillingInfoDto,
} from '@hms/shared';

const basePath = '/checkouts';

/**
 * Checkout Service
 * Pure API client - no state, no MobX, no business logic
 */
export const checkoutService = {
    /**
     * Get all active checkout sessions from API
     */
    async getCheckouts(): Promise<CheckoutResponseDto[]> {
        const response = await ApiService.get<CheckoutResponseDto[]>(basePath);
        return response.data;
    },

    /**
     * Start new checkout session via API
     */
    async startCheckout(data: CreateCheckoutDto): Promise<CheckoutResponseDto> {
        const response = await ApiService.post<CheckoutResponseDto>(basePath, data);
        return response.data;
    },

    /**
     * Update charges via API
     */
    async updateCharges(checkoutId: string, data: UpdateChargesDto): Promise<CheckoutResponseDto> {
        const response = await ApiService.patch<CheckoutResponseDto>(
            `${basePath}/${checkoutId}/charges`,
            data
        );
        return response.data;
    },

    /**
     * Update billing info via API
     */
    async updateBillingInfo(checkoutId: string, data: UpdateBillingInfoDto): Promise<CheckoutResponseDto> {
        const response = await ApiService.patch<CheckoutResponseDto>(
            `${basePath}/${checkoutId}/billing-info`,
            data
        );
        return response.data;
    },

    /**
     * Link inspection to checkout via API
     */
    async recordInspection(checkoutId: string, inspectionId: string): Promise<CheckoutResponseDto> {
        const response = await ApiService.patch<CheckoutResponseDto>(
            `${basePath}/${checkoutId}/inspection`,
            { inspectionId }
        );
        return response.data;
    },

    /**
     * Process payment via API
     */
    async processPayment(checkoutId: string, data: ProcessPaymentDto): Promise<CheckoutResponseDto> {
        const response = await ApiService.patch<CheckoutResponseDto>(
            `${basePath}/${checkoutId}/payment`,
            data
        );
        return response.data;
    },

    /**
     * Complete checkout via API
     */
    async completeCheckout(checkoutId: string): Promise<{ billing: unknown; room: unknown; }> {
        const response = await ApiService.post(`${basePath}/${checkoutId}/complete`);
        return response.data;
    },

    /**
     * Cancel checkout via API
     */
    async cancelCheckout(checkoutId: string, deleteItemIds?: string[]): Promise<void> {
        await ApiService.delete(`${basePath}/${checkoutId}`, {
            data: { deleteItemIds },
        });
    },

    /**
     * Update discount via API
     */
    async updateDiscount(checkoutId: string, discount: number): Promise<CheckoutResponseDto> {
        const response = await ApiService.patch<CheckoutResponseDto>(
            `${basePath}/${checkoutId}/discount`,
            { discount }
        );
        return response.data;
    },

    /**
     * Update checkout date via API
     */
    async updateCheckoutDate(checkoutId: string, checkOutDate: Date): Promise<CheckoutResponseDto> {
        const response = await ApiService.patch<CheckoutResponseDto>(
            `${basePath}/${checkoutId}/checkout-date`,
            { checkOutDate }
        );
        return response.data;
    },

    /**
     * Remove charge via API
     */
    async removeCharge(checkoutId: string, chargeId: string): Promise<CheckoutResponseDto> {
        const response = await ApiService.delete<CheckoutResponseDto>(
            `${basePath}/${checkoutId}/charges/${chargeId}`
        );
        return response.data;
    },

    /**
     * Create inspection and link to checkout
     */
    async createInspection(checkoutId: string, roomId: string): Promise<string> {
        // Import dynamically to avoid circular dependency
        const { inspectionService } = await import('@/features/RoomOperations/Services/inspectionService');

        // 1. Create room inspection in database
        const inspection = await inspectionService.createInspection({ roomId });

        // 2. Link inspection to checkout
        await checkoutService.recordInspection(checkoutId, inspection.id);

        return inspection.id;
    },
};

export default checkoutService;
