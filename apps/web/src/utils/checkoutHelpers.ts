import { checkoutStore, inspectionStore } from '@/stores';
import type { RoomWithDetails } from '@/stores/roomsStore';
import type { CheckoutSession, CheckoutCharge, CheckoutChargeType } from '@/stores/checkoutStore';
import { CheckoutSessionStatus } from '@/stores/checkoutStore';
import { inspectionService } from '@/features/RoomOperations/Services/inspectionService';
import { BillingType, type CheckinResponseDto } from '@hms/shared';
import checkoutService from '@/features/FrontDesk/Services/checkoutService';

// Helper to map API charge to CheckoutCharge
export const mapApiChargeToCheckoutCharge = (c: {
    id: string;
    type: string;
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
    productId?: string;
}): CheckoutCharge => ({
    id: c.id,
    type: c.type as CheckoutChargeType,
    description: c.description,
    quantity: c.quantity,
    unitPrice: c.unitPrice,
    total: c.amount,
    productId: c.productId,
});

/**
 * Load checkout sessions from API and update store
 * This is shared between CheckoutController and InspectionController
 */
export const loadCheckoutSessions = async (): Promise<void> => {
    try {
        const checkouts = await checkoutService.getCheckouts();

        // Build a map of existing tasks by inspectionId to preserve them
        const existingTasksByInspectionId = new Map<string, typeof inspectionStore.tasks extends Map<string, infer T> ? T : never>();
        inspectionStore.tasks.forEach((task) => {
            if (task.inspectionId) {
                existingTasksByInspectionId.set(task.inspectionId, task);
            }
        });

        // Track which inspectionIds are still active (from API)
        const activeInspectionIds = new Set<string>();

        // Filter active checkouts and map to sessions
        const activeCheckouts = checkouts.filter(c => (c as unknown as { status: string; }).status === 'active');

        const sessions: CheckoutSession[] = activeCheckouts.map(checkout => {
            const co = checkout as unknown as {
                id: string;
                roomId: string;
                roomNumber: string;
                guestName: string;
                guestPhone?: string;
                checkinId?: string;
                depositAmount?: number;
                checkInDate: string;
                checkOutDate: string;
                charges: Array<{ id: string; type: string; description: string; quantity: number; unitPrice: number; amount: number; productId?: string; }>;
                totalAmount: number;
                paidAmount: number;
                paymentMethod?: string;
                paymentNote?: string;
                createdAt: string;
                status: string;
                inspectionId?: string;
                inspection?: { status: string; };
                billingType?: BillingType;
                discount?: number;
                checkin?: CheckinResponseDto;
            };

            // Determine workflow status
            let workflowStatus = CheckoutSessionStatus.PENDING_INSPECTION;
            if (co.status === 'completed') {
                workflowStatus = CheckoutSessionStatus.COMPLETED;
            } else if (co.inspectionId) {
                const inspectionStatus = co.inspection?.status;
                if (inspectionStatus === 'passed' || inspectionStatus === 'failed') {
                    workflowStatus = CheckoutSessionStatus.READY_FOR_PAYMENT;
                } else {
                    workflowStatus = CheckoutSessionStatus.INSPECTING;
                }
            }

            // Build session
            const session: CheckoutSession = {
                id: co.id,
                room: {
                    id: co.roomId,
                    number: co.roomNumber,
                    status: 'occupied',
                    cleaningStatus: 'dirty',
                    hotelId: '',
                    roomTypeId: '',
                    floor: 0,
                    isActive: true,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                } as unknown as RoomWithDetails,
                createdAt: new Date(co.createdAt),
                status: workflowStatus,
                guestName: co.guestName,
                guestPhone: co.guestPhone,
                guestCitizenId: co.checkin?.guest?.citizenId,
                companyName: co.checkin?.guest?.companyName,
                taxId: co.checkin?.guest?.taxId,
                address: co.checkin?.guest?.address,
                subDistrict: co.checkin?.guest?.subDistrict,
                district: co.checkin?.guest?.district,
                province: co.checkin?.guest?.province,
                zipCode: co.checkin?.guest?.zipCode ? String(co.checkin?.guest?.zipCode) : undefined,
                isTaxInvoiceRequired: co.checkin?.guest?.isTaxInvoiceRequired,
                checkInDate: new Date(co.checkInDate),
                checkOutDate: new Date(co.checkOutDate),
                checkinId: co.checkinId,
                depositAmount: Number(co.depositAmount || 0),
                discount: Number(co.discount || 0),
                charges: co.charges.map(mapApiChargeToCheckoutCharge),
                totalAmount: Number(co.totalAmount),
                paidAmount: Number(co.paidAmount),
                paymentMethod: co.paymentMethod as CheckoutSession['paymentMethod'],
                paymentNote: co.paymentNote,
                billingType: co.billingType,
            };

            // Handle inspection task linking
            if (co.inspectionId) {
                activeInspectionIds.add(co.inspectionId);
                let task = existingTasksByInspectionId.get(co.inspectionId);
                if (!task) {
                    task = inspectionStore.createTask(session.id, session.room, session.guestName);
                    inspectionStore.setInspectionId(task.id, co.inspectionId);

                    if (workflowStatus === CheckoutSessionStatus.READY_FOR_PAYMENT) {
                        inspectionService.getInspection(co.inspectionId).then((data) => {
                            if (data && task) {
                                inspectionStore.completeInspection(
                                    task.id,
                                    data.damageItems.map(item => ({
                                        id: item.itemId,
                                        damageItemMasterId: item.itemId,
                                        name: item.itemName,
                                        description: item.description,
                                        quantity: item.quantity,
                                        repairCost: item.repairCost,
                                        photos: item.photos || []
                                    })),
                                    data.minibarItems.map(item => ({
                                        id: item.productId || `minibar-${Date.now()}-${Math.random()}`,
                                        productId: item.productId,
                                        productName: item.productName,
                                        quantity: item.quantity,
                                        unitPrice: item.unitPrice,
                                        total: item.total
                                    })),
                                    data.notes || ''
                                );
                            }
                        }).catch(err => console.error('Failed to load inspection:', err));
                    }
                }
                session.inspectionTaskId = task.id;
            }

            return session;
        });

        // Clean up old inspection tasks
        inspectionStore.tasks.forEach((task, taskId) => {
            if (task.inspectionId && !activeInspectionIds.has(task.inspectionId)) {
                inspectionStore.tasks.delete(taskId);
            } else if (!task.inspectionId) {
                inspectionStore.tasks.delete(taskId);
            }
        });

        checkoutStore.setSessions(sessions);
    } catch (error) {
        console.error('[loadCheckoutSessions] Failed to load sessions:', error);
    }
};

/**
 * Start a new checkout session for a room
 * This is shared between CheckoutController and other services
 */
export const startCheckoutSession = async (room: RoomWithDetails): Promise<CheckoutSession | null> => {
    const guestName = room.currentGuest?.name || 'แขก Walk-in';
    const guestPhone = room.currentGuest?.phone;
    let checkInDate = room.currentGuest?.checkinTime ? new Date(room.currentGuest.checkinTime) : new Date();
    let checkOutDate = room.currentGuest?.billingType === BillingType.DAILY ? new Date(room.currentGuest?.checkoutTime || '') : new Date();
    const guestId = room.currentGuest?.id;

    // Determine billing type
    let billingType: BillingType = BillingType.DAILY;
    const guestBillingType = room.currentGuest?.billingType;
    if (guestBillingType === BillingType.HOURLY) billingType = BillingType.HOURLY;
    else if (guestBillingType === BillingType.TEMPORARY) billingType = BillingType.TEMPORARY;

    let quantity = 1;
    let description = '';
    let roomprice = 0;

    if (billingType === BillingType.DAILY) {
        const _checkInDay = new Date(checkInDate);
        _checkInDay.setHours(0, 0, 0, 0);
        const _checkOutDay = new Date(checkOutDate);
        _checkOutDay.setHours(0, 0, 0, 0);
        const nights = Math.ceil((_checkOutDay.getTime() - _checkInDay.getTime()) / (24 * 60 * 60 * 1000));
        quantity = Math.max(1, nights);
        description = `ค่าห้องพัก ${quantity} คืน`;
        const basePrice = room.roomType?.basePrice || 0;
        const promotionPrice = room.roomType?.promotionBasePrice;
        roomprice = (promotionPrice && promotionPrice > 0) ? promotionPrice : basePrice;
    } else if (billingType === BillingType.TEMPORARY) {
        quantity = 1;
        description = `ค่าห้องพักชั่วคราว`;
        const tempPrice = room.roomType?.temporaryPrice || 0;
        const promotionTempPrice = room.roomType?.promotionTemporaryPrice;
        roomprice = (promotionTempPrice && promotionTempPrice > 0) ? promotionTempPrice : tempPrice;
    } else {
        const _checkInHour = new Date(checkInDate);
        const _checkOutHour = new Date(checkOutDate);
        const hours = Math.ceil((_checkOutHour.getTime() - _checkInHour.getTime()) / (60 * 60 * 1000));
        quantity = Math.max(1, hours);
        description = `ค่าห้องพัก ${quantity} ชั่วโมง`;
        const pricePerHour = room.roomType?.pricePerHour || 0;
        const promotionPricePerHour = room.roomType?.promotionPricePerHour;
        roomprice = (promotionPricePerHour && promotionPricePerHour > 0) ? promotionPricePerHour : pricePerHour;
    }

    try {
        const checkout = await checkoutService.startCheckout({
            roomId: room.id,
            roomNumber: room.number,
            guestName,
            guestPhone,
            checkInDate,
            checkOutDate,
            billingType: billingType as unknown as 'daily',
            charges: [{ type: 'room', description, quantity, unitPrice: roomprice }],
            guestId
        });

        checkOutDate = checkout.checkOutDate;
        checkInDate = checkout.checkInDate;

        const session: CheckoutSession = {
            id: checkout.id,
            room,
            createdAt: new Date(checkout.createdAt),
            status: CheckoutSessionStatus.PENDING_INSPECTION,
            guestName,
            guestPhone,
            guestCitizenId: checkout.checkin?.guest?.citizenId,
            companyName: checkout.checkin?.guest?.companyName,
            taxId: checkout.checkin?.guest?.taxId,
            address: checkout.checkin?.guest?.address,
            subDistrict: checkout.checkin?.guest?.subDistrict,
            district: checkout.checkin?.guest?.district,
            province: checkout.checkin?.guest?.province,
            zipCode: checkout.checkin?.guest?.zipCode ? String(checkout.checkin?.guest?.zipCode) : undefined,
            isTaxInvoiceRequired: checkout.checkin?.guest?.isTaxInvoiceRequired,
            checkInDate,
            checkOutDate,
            billingType,
            checkinId: checkout.checkinId,
            depositAmount: Number(checkout.depositAmount || 0),
            discount: Number(checkout.discount || 0),
            charges: checkout.charges.map(mapApiChargeToCheckoutCharge),
            totalAmount: Number(checkout.totalAmount),
            paidAmount: Number(checkout.paidAmount),
        };

        checkoutStore.setSession(session);
        checkoutStore.setActiveSession(session.id);
        return session;
    } catch (error) {
        console.error('Failed to start checkout:', error);
        throw error;
    }
};
