/**
 * Checkout Session Status - UI workflow status
 */
export enum CheckoutSessionStatus {
    PENDING_INSPECTION = 'pending_inspection', // รอส่งตรวจ
    INSPECTING = 'inspecting',                 // กำลังตรวจ (รอ housekeeping)
    READY_FOR_PAYMENT = 'ready_for_payment',   // ตรวจเสร็จ พร้อมชำระเงิน
    COMPLETED = 'completed',                   // ชำระเงินเรียบร้อย
}

/**
 * Charge type for checkout charges
 */
export type CheckoutChargeType = 'room' | 'damage' | 'minibar' | 'other' | 'order' | 'extra-guest';
