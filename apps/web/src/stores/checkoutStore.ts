import { makeAutoObservable } from 'mobx';
import type { RoomWithDetails } from './roomsStore';
import { BillingType, PaymentMethod, CheckoutSessionStatus } from '@hms/shared';
import type { CheckoutChargeType } from '@hms/shared';

// Re-export for backward compatibility
export { CheckoutSessionStatus } from '@hms/shared';
export type { CheckoutChargeType } from '@hms/shared';

export interface CheckoutCharge {
    id: string;
    type: CheckoutChargeType;
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
    productId?: string;
}

export interface CheckoutSession {
    id: string;
    room: RoomWithDetails;
    createdAt: Date;
    status: CheckoutSessionStatus;
    inspectionTaskId?: string;

    // Guest info
    guestName: string;
    guestPhone?: string;
    guestCitizenId?: string;
    companyName?: string;
    taxId?: string;
    address?: string;
    subDistrict?: string;
    district?: string;
    province?: string;
    zipCode?: string;
    isTaxInvoiceRequired?: boolean;

    checkInDate: Date;
    checkOutDate: Date;
    billingType?: BillingType;
    // Deposit
    checkinId?: string;
    depositAmount: number;
    discount: number;

    // Charges
    charges: CheckoutCharge[];
    totalAmount: number;

    // Payment
    paidAmount: number;
    paymentMethod?: PaymentMethod;
    paymentNote?: string;
}


class CheckoutStore {

    sessions: Map<string, CheckoutSession> = new Map();
    activeSessionId: string | null = null;

    // Payment dialog state
    showPaymentDialog: boolean = false;
    paymentSessionId: string | null = null;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // ============================================
    // Computed / Getters
    // ============================================

    get sessionsArray(): CheckoutSession[] {
        return Array.from(this.sessions.values());
    }

    get activeSession(): CheckoutSession | null {
        return this.activeSessionId
            ? this.sessions.get(this.activeSessionId) || null
            : null;
    }

    get paymentSession(): CheckoutSession | null {
        return this.paymentSessionId
            ? this.sessions.get(this.paymentSessionId) || null
            : null;
    }

    get remainingBalance(): number {
        if (!this.paymentSession) return 0;
        const totalAmount = Number(this.paymentSession.totalAmount);
        const depositAmount = Number(this.paymentSession.depositAmount) || 0;
        const discount = Number(this.paymentSession.discount) || 0;
        const paidAmount = Number(this.paymentSession.paidAmount);
        return totalAmount - discount - depositAmount - paidAmount;
    }

    get isFullyPaid(): boolean {
        if (!this.paymentSession) return false;
        const totalAmount = Number(this.paymentSession.totalAmount);
        const depositAmount = Number(this.paymentSession.depositAmount) || 0;
        const discount = Number(this.paymentSession.discount) || 0;
        const paidAmount = Number(this.paymentSession.paidAmount);
        return paidAmount >= (totalAmount - discount - depositAmount);
    }

    get shouldRefund(): boolean {
        if (!this.paymentSession) return false;
        const totalAmount = Number(this.paymentSession.totalAmount);
        const depositAmount = Number(this.paymentSession.depositAmount) || 0;
        const discount = Number(this.paymentSession.discount) || 0;
        return depositAmount > (totalAmount - discount);
    }

    get refundAmount(): number {
        if (!this.shouldRefund || !this.paymentSession) return 0;
        const totalAmount = Number(this.paymentSession.totalAmount);
        const depositAmount = Number(this.paymentSession.depositAmount) || 0;
        const discount = Number(this.paymentSession.discount) || 0;
        return depositAmount - (totalAmount - discount);
    }

    // ============================================
    // Setters / Actions (Pure state updates only)
    // ============================================

    setActiveSession(sessionId: string) {
        this.activeSessionId = sessionId;
    }

    /**
     * Clear all sessions and reset state
     */
    clearSessions() {
        this.sessions.clear();
        this.activeSessionId = null;
    }

    /**
     * Add or update a session
     */
    setSession(session: CheckoutSession) {
        this.sessions.set(session.id, session);
    }

    /**
     * Add multiple sessions (for bulk loading)
     */
    setSessions(sessions: CheckoutSession[]) {
        this.sessions.clear();
        sessions.forEach(session => {
            this.sessions.set(session.id, session);
        });
        // Set first session as active if none selected
        if (!this.activeSessionId && sessions.length > 0) {
            this.activeSessionId = sessions[0].id;
        }
    }

    /**
     * Remove a session
     */
    removeSession(sessionId: string) {
        this.sessions.delete(sessionId);
        if (this.activeSessionId === sessionId) {
            this.activeSessionId = this.sessionsArray[0]?.id || null;
        }
    }

    /**
     * Update session status
     */
    updateSessionStatus(sessionId: string, status: CheckoutSessionStatus) {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.status = status;
        }
    }

    /**
     * Update session inspection task ID
     */
    updateSessionInspectionTaskId(sessionId: string, taskId: string) {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.inspectionTaskId = taskId;
        }
    }

    /**
     * Update session charges
     */
    updateSessionCharges(sessionId: string, charges: CheckoutCharge[], totalAmount: number) {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.charges = charges;
            session.totalAmount = totalAmount;
        }
    }

    /**
     * Update session discount
     */
    updateSessionDiscount(sessionId: string, discount: number) {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.discount = discount;
        }
    }

    /**
     * Update session checkout date
     */
    updateSessionCheckoutDate(sessionId: string, checkOutDate: Date) {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.checkOutDate = checkOutDate;
        }
    }

    /**
     * Update session billing info
     */
    updateSessionBillingInfo(sessionId: string, info: Partial<CheckoutSession>) {
        const session = this.sessions.get(sessionId);
        if (session) {
            if (info.guestName !== undefined) session.guestName = info.guestName;
            if (info.guestPhone !== undefined) session.guestPhone = info.guestPhone;
            if (info.guestCitizenId !== undefined) session.guestCitizenId = info.guestCitizenId;
            if (info.companyName !== undefined) session.companyName = info.companyName;
            if (info.taxId !== undefined) session.taxId = info.taxId;
            if (info.address !== undefined) session.address = info.address;
            if (info.subDistrict !== undefined) session.subDistrict = info.subDistrict;
            if (info.district !== undefined) session.district = info.district;
            if (info.province !== undefined) session.province = info.province;
            if (info.zipCode !== undefined) session.zipCode = info.zipCode;
            if (info.isTaxInvoiceRequired !== undefined) session.isTaxInvoiceRequired = info.isTaxInvoiceRequired;
        }
    }

    /**
     * Update session payment
     */
    updateSessionPayment(sessionId: string, paidAmount: number, method: PaymentMethod, note?: string) {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.paidAmount = Number(session.paidAmount) + paidAmount;
            session.paymentMethod = method;
            if (note) session.paymentNote = note;

            // Check if fully paid
            const totalAmount = Number(session.totalAmount);
            const depositAmount = Number(session.depositAmount) || 0;
            const discount = Number(session.discount) || 0;
            const amountDue = totalAmount - discount - depositAmount;

            if (Number(session.paidAmount) >= amountDue) {
                session.status = CheckoutSessionStatus.COMPLETED;
            }
        }
    }

    // ============================================
    // Payment Dialog Actions
    // ============================================

    openPaymentDialog(sessionId: string) {
        this.showPaymentDialog = true;
        this.paymentSessionId = sessionId;
    }

    closePaymentDialog() {
        this.showPaymentDialog = false;
        this.paymentSessionId = null;
    }

    // ============================================
    // Reset
    // ============================================

    resetAll() {
        this.sessions.clear();
        this.activeSessionId = null;
        this.showPaymentDialog = false;
        this.paymentSessionId = null;
    }
}

export const checkoutStore = new CheckoutStore();