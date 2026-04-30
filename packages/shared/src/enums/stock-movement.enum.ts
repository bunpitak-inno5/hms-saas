export enum StockMovementType {
    IN = 'IN',
    OUT = 'OUT',
    ADJUST = 'ADJUST'
}

export enum StockMovementReason {
    PURCHASE = 'PURCHASE', // ซื้อเข้า
    SALE = 'SALE', // ขายออก (Order)
    USAGE = 'USAGE', // เบิกใช้ภายใน
    DAMAGED = 'DAMAGED', // ชำรุด/แตกหัก
    EXPIRED = 'EXPIRED', // หมดอายุ
    CORRECTION = 'CORRECTION', // ปรับปรุงยอด (นับสต็อกไม่ตรง)
    RETURN = 'RETURN', // ลูกค้าคืนของ
    OTHER = 'OTHER'
}
