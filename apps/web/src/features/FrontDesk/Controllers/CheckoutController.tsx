import { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { useSnackbar } from 'notistack';
import { checkoutStore, roomsStore, inspectionStore } from '@/stores';
import { roomsController } from './RoomsController';
import CheckoutView from '../Views/CheckoutView';
import { AddCheckoutDialog } from '@/components/FrontDesk/Checkout/AddCheckoutDialog';
import AddExtraChargeDialog from '@/components/ExtraCharges/AddExtraChargeDialog';
import { PaymentDialog } from '@/components/FrontDesk/Checkout/PaymentDialog';
import { ReceiptDialog } from '@/components/FrontDesk/Checkout/ReceiptDialog';
import { CancelCheckoutDialog } from '@/components/FrontDesk/Checkout/CancelCheckoutDialog';
import { RoomStatus, type UpdateBillingInfoDto } from '@hms/shared';
import { checkoutService } from '../Services/checkoutService';
import type { CheckoutSession } from '@/stores/checkoutStore';
import { CheckoutSessionStatus } from '@/stores/checkoutStore';
import { loadCheckoutSessions, startCheckoutSession, mapApiChargeToCheckoutCharge } from '@/utils/checkoutHelpers';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

export const CheckoutController = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [showAddDialog, setShowAddDialog] = useState(false);
    const [showAddChargeDialog, setShowAddChargeDialog] = useState(false);
    const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
    const [showReceiptDialog, setShowReceiptDialog] = useState(false);
    const [receiptSession, setReceiptSession] = useState<CheckoutSession | null>(null);
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [cancelSessionId, setCancelSessionId] = useState<string | null>(null);

    // Load sessions on mount
    useEffect(() => {
        void runPageLoad(async () => {
            try {
                await roomsController.fetchRooms();
                await loadCheckoutSessions();
            } catch (error) {
                console.error('Failed to load checkout data:', error);
            }
        });
    }, [runPageLoad]);

    // Data from stores
    const sessions = checkoutStore.sessionsArray;
    const activeSession = checkoutStore.activeSession;
    const activeSessionId = checkoutStore.activeSessionId;

    // Get occupied rooms (filter out rooms already in checkout)
    const checkoutRoomIds = new Set(sessions.map(s => s.room.id));
    const occupiedRooms = roomsStore.rooms.filter(
        room => room?.status === RoomStatus.OCCUPIED && !checkoutRoomIds.has(room.id)
    );

    // ============================================
    // Handlers
    // ============================================

    const handleTabChange = (sessionId: string) => {
        checkoutStore.setActiveSession(sessionId);
    };

    const handleAddCheckout = () => {
        setShowAddDialog(true);
    };

    const handleCloseAddDialog = () => {
        setShowAddDialog(false);
    };

    const handleConfirmAddCheckout = async (roomIds: string[]) => {
        try {
            for (const roomId of roomIds) {
                const room = occupiedRooms.find(r => r.id === roomId);
                if (room) {
                    await startCheckoutSession(room);
                }
            }

            setShowAddDialog(false);
            enqueueSnackbar(`เพิ่มห้องเช็คเอาท์ ${roomIds.length} ห้องแล้ว`, { variant: 'success' });
        } catch (error) {
            console.error('Failed to add checkout:', error);
            enqueueSnackbar('เกิดข้อผิดพลาดในการเพิ่มห้องเช็คเอาท์', { variant: 'error' });
        }
    };

    const handleRefresh = async () => {
        await runPageLoad(async () => {
            try {
                await roomsController.fetchRooms();
                await loadCheckoutSessions();
                enqueueSnackbar('รีเฟรชข้อมูลสำเร็จ', { variant: 'success' });
            } catch {
                enqueueSnackbar('เกิดข้อผิดพลาดในการรีเฟรชข้อมูล', { variant: 'error' });
            }
        });
    };

    const handleSendInspection = async (sessionId: string) => {
        try {
            const session = checkoutStore.sessionsArray.find(s => s.id === sessionId);
            if (!session) return;

            // Create inspection via service and link to checkout
            const inspectionId = await checkoutService.createInspection(sessionId, session.room.id);

            // Create local inspection task for UI tracking
            const task = inspectionStore.createTask(sessionId, session.room, session.guestName);
            inspectionStore.setInspectionId(task.id, inspectionId);

            // Update store
            checkoutStore.updateSessionStatus(sessionId, CheckoutSessionStatus.INSPECTING);
            checkoutStore.updateSessionInspectionTaskId(sessionId, task.id);

            enqueueSnackbar('ส่งห้องไปตรวจสอบแล้ว', { variant: 'info' });
        } catch (error) {
            console.error('Failed to send for inspection:', error);
            enqueueSnackbar('เกิดข้อผิดพลาดในการส่งตรวจห้อง', { variant: 'error' });
        }
    };

    const handleOpenPayment = (sessionId: string) => {
        checkoutStore.openPaymentDialog(sessionId);
    };

    const handleCancelCheckout = (sessionId: string) => {
        setCancelSessionId(sessionId);
        setShowCancelDialog(true);
    };

    const handleConfirmCancelCheckout = async (deleteItemIds: string[]) => {
        if (!cancelSessionId) return;

        try {
            const session = checkoutStore.sessionsArray.find(s => s.id === cancelSessionId);

            // Call API to cancel checkout
            await checkoutService.cancelCheckout(cancelSessionId, deleteItemIds);

            // If session has inspection task, cancel it
            if (session?.inspectionTaskId) {
                inspectionStore.cancelTask(session.inspectionTaskId);
            }

            // Remove from store
            checkoutStore.removeSession(cancelSessionId);

            enqueueSnackbar('ยกเลิกการเช็คเอาท์แล้ว', { variant: 'info' });
            setShowCancelDialog(false);
            setCancelSessionId(null);
        } catch (error) {
            console.error('Failed to cancel checkout:', error);
            enqueueSnackbar('เกิดข้อผิดพลาดในการยกเลิก', { variant: 'error' });
        }
    };

    const handleCloseCancelDialog = () => {
        setShowCancelDialog(false);
        setCancelSessionId(null);
    };

    const handleRemoveCharge = async (sessionId: string, chargeId: string) => {
        try {
            const checkout = await checkoutService.removeCharge(sessionId, chargeId);
            checkoutStore.updateSessionCharges(
                sessionId,
                checkout.charges.map(mapApiChargeToCheckoutCharge),
                checkout.totalAmount
            );
            enqueueSnackbar('ลบรายการค่าใช้จ่ายแล้ว', { variant: 'info' });
        } catch {
            enqueueSnackbar('เกิดข้อผิดพลาดในการลบรายการ', { variant: 'error' });
        }
    };

    const handleAddCharge = (sessionId: string) => {
        setSelectedSessionId(sessionId);
        setShowAddChargeDialog(true);
    };

    const handleAddChargeSuccess = async () => {
        // Refresh session to get new orders
        await loadCheckoutSessions();
        setShowAddChargeDialog(false);
        setSelectedSessionId(null);
    };

    const handleCloseAddChargeDialog = () => {
        setShowAddChargeDialog(false);
        setSelectedSessionId(null);
    };

    const handleCloseCompleted = (sessionId: string) => {
        const session = checkoutStore.sessionsArray.find(s => s.id === sessionId);
        if (!session || session.status !== CheckoutSessionStatus.COMPLETED) return;
        checkoutStore.removeSession(sessionId);
        enqueueSnackbar('ปิดรายการเช็คเอาท์แล้ว', { variant: 'success' });
    };

    const handleCompleteCheckout = async (sessionId: string) => {
        try {
            // Call API to complete checkout
            await checkoutService.completeCheckout(sessionId);

            // Update store
            checkoutStore.updateSessionStatus(sessionId, CheckoutSessionStatus.COMPLETED);

            // Force reload rooms
            await roomsController.fetchRooms();

            enqueueSnackbar('เช็คเอาท์สำเร็จ', { variant: 'success' });
        } catch (error) {
            console.error('Failed to complete checkout:', error);
            enqueueSnackbar('เกิดข้อผิดพลาดในการเช็คเอาท์', { variant: 'error' });
        }
    };

    const handleOpenReceipt = (sessionId: string) => {
        const session = sessions.find(s => s.id === sessionId);
        if (session) {
            setReceiptSession(session);
            setShowReceiptDialog(true);
        }
    };

    const handleCloseReceipt = () => {
        setShowReceiptDialog(false);
        setReceiptSession(null);
    };

    const handleUpdateBillingInfo = async (sessionId: string, data: UpdateBillingInfoDto): Promise<void> => {
        try {
            await checkoutService.updateBillingInfo(sessionId, data);
            checkoutStore.updateSessionBillingInfo(sessionId, data);
            enqueueSnackbar('อัพเดทข้อมูลสำเร็จ', { variant: 'success' });
        } catch (error) {
            console.error('Failed to update billing info:', error);
            enqueueSnackbar('เกิดข้อผิดพลาดในการอัพเดทข้อมูล', { variant: 'error' });
            throw error;
        }
    };

    const handleUpdateCheckoutDate = async (sessionId: string, newDate: Date) => {
        try {
            const checkout = await checkoutService.updateCheckoutDate(sessionId, newDate);
            checkoutStore.updateSessionCheckoutDate(sessionId, new Date(checkout.checkOutDate));
            checkoutStore.updateSessionCharges(
                sessionId,
                checkout.charges.map(mapApiChargeToCheckoutCharge),
                checkout.totalAmount
            );
            enqueueSnackbar('อัพเดทวัน-เวลาเช็คเอาท์สำเร็จ', { variant: 'success' });
        } catch (error) {
            console.error('Failed to update checkout date:', error);
            enqueueSnackbar('เกิดข้อผิดพลาดในการอัพเดทวัน-เวลาเช็คเอาท์', { variant: 'error' });
        }
    };

    const handleUpdateDiscount = async (sessionId: string, discount: number) => {
        try {
            await checkoutService.updateDiscount(sessionId, discount);
            checkoutStore.updateSessionDiscount(sessionId, discount);
            enqueueSnackbar('อัพเดทส่วนลดสำเร็จ', { variant: 'success' });
        } catch (error) {
            console.error('Failed to update discount:', error);
            enqueueSnackbar('เกิดข้อผิดพลาดในการอัพเดทส่วนลด', { variant: 'error' });
        }
    };

    const selectedSession = sessions.find(s => s.id === selectedSessionId);

    return (
        <>
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลเช็คเอาท์..." />
            <CheckoutView
                sessions={sessions}
                activeSession={activeSession}
                activeSessionId={activeSessionId}
                onTabChange={handleTabChange}
                onAddCheckout={handleAddCheckout}
                onRefresh={handleRefresh}
                onSendInspection={handleSendInspection}
                onOpenPayment={handleOpenPayment}
                onCancelCheckout={handleCancelCheckout}
                onRemoveCharge={handleRemoveCharge}
                onAddCharge={handleAddCharge}
                onCloseCompleted={handleCloseCompleted}
                onOpenReceipt={handleOpenReceipt}
                onUpdateCheckoutDate={handleUpdateCheckoutDate}
                onUpdateDiscount={handleUpdateDiscount}
                onCompleteCheckout={handleCompleteCheckout}
                onUpdateBillingInfo={handleUpdateBillingInfo}
            />

            {/* Add Checkout Dialog */}
            <AddCheckoutDialog
                open={showAddDialog}
                onClose={handleCloseAddDialog}
                onConfirm={handleConfirmAddCheckout}
                occupiedRooms={occupiedRooms}
            />

            {/* Add Charge Dialog (Replaced with AddExtraChargeDialog) */}
            {selectedSession && (
                <AddExtraChargeDialog
                    open={showAddChargeDialog}
                    roomId={selectedSession.room.id}
                    roomNumber={selectedSession.room.number}
                    isCheckout={true}
                    onClose={handleCloseAddChargeDialog}
                    onSuccess={handleAddChargeSuccess}
                />
            )}

            {/* Payment Dialog */}
            <PaymentDialog />

            {/* Receipt Dialog */}
            <ReceiptDialog
                open={showReceiptDialog}
                onClose={handleCloseReceipt}
                session={receiptSession}
                onSave={handleUpdateBillingInfo}
            />

            {/* Cancel Checkout Dialog */}
            {cancelSessionId && (
                <CancelCheckoutDialog
                    open={showCancelDialog}
                    sessionId={cancelSessionId}
                    roomNumber={sessions.find(s => s.id === cancelSessionId)?.room.number || ''}
                    onClose={handleCloseCancelDialog}
                    onConfirm={handleConfirmCancelCheckout}
                />
            )}
        </>
    );
});
