export function getPaymentMethodText(paymentMethod?: string | null): string {
    if (!paymentMethod) return '-';

    const key = paymentMethod.trim();

    // Support both backend/DTO strings (cash/card/transfer) and UI/legacy enum-like values.
    const normalized = key.toLowerCase();

    const map: Record<string, string> = {
        cash: 'เงินสด',
        card: 'บัตรเครดิต/เดบิต',
        transfer: 'โอนเงิน',
        credit_card: 'บัตรเครดิต',
    };

    return map[normalized] || map[key] || key;
}
