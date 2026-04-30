import React, { useState, useCallback } from 'react';
import { observer } from 'mobx-react-lite';
import { useSnackbar } from 'notistack';
import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from '@mui/material';
import StayHistoryView from '../Views/StayHistoryView';
import reportsService from '../Services/reportsService';
import { PageDto, BillingResponseDto, UpdateBillingInfoDto, StayHistoryPageOptionsDto } from '@hms/shared';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const StayHistoryController: React.FC = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [cancelConfirm, setCancelConfirm] = useState<{ open: boolean; billing: BillingResponseDto | null }>({
        open: false,
        billing: null,
    });
    const [restoreConfirm, setRestoreConfirm] = useState<{ open: boolean; billing: BillingResponseDto | null }>({
        open: false,
        billing: null,
    });

    const fetchHistory = useCallback(async (params: StayHistoryPageOptionsDto): Promise<PageDto<BillingResponseDto>> => {
        return runPageLoad(async () => {
            return await reportsService.getStayHistory(params);
        });
    }, [runPageLoad]);

    const handleUpdateBilling = useCallback(async (id: string, data: UpdateBillingInfoDto) => {
        return runPageLoad(async () => {
            await reportsService.updateBillingInfo(id, data);
            setRefreshTrigger(prev => prev + 1); // Refresh list after update
        });
    }, [runPageLoad]);

    const handleCancelBilling = useCallback((billing: BillingResponseDto) => {
        setCancelConfirm({ open: true, billing });
    }, []);

    const handleRestoreBilling = useCallback((billing: BillingResponseDto) => {
        setRestoreConfirm({ open: true, billing });
    }, []);

    const confirmCancelBilling = useCallback(async () => {
        const billing = cancelConfirm.billing;
        if (!billing) return;

        setCancelConfirm({ open: false, billing: null });

        return runPageLoad(async () => {
            try {
                await reportsService.cancelBilling(billing.id);
                enqueueSnackbar('ยกเลิกบิลสำเร็จ', { variant: 'success' });
                setRefreshTrigger(prev => prev + 1);
            } catch (error) {
                console.error('Failed to cancel billing:', error);
                enqueueSnackbar('ไม่สามารถยกเลิกบิลได้', { variant: 'error' });
            }
        });
    }, [cancelConfirm.billing, runPageLoad, enqueueSnackbar]);

    const confirmRestoreBilling = useCallback(async () => {
        const billing = restoreConfirm.billing;
        if (!billing) return;

        setRestoreConfirm({ open: false, billing: null });

        return runPageLoad(async () => {
            try {
                await reportsService.restoreBilling(billing.id);
                enqueueSnackbar('เรียกคืนบิลสำเร็จ', { variant: 'success' });
                setRefreshTrigger(prev => prev + 1);
            } catch (error) {
                console.error('Failed to restore billing:', error);
                enqueueSnackbar('ไม่สามารถเรียกคืนบิลได้', { variant: 'error' });
            }
        });
    }, [restoreConfirm.billing, runPageLoad, enqueueSnackbar]);

    return (
        <>
            <StayHistoryView
                refreshTrigger={refreshTrigger}
                onFetchData={fetchHistory}
                onUpdateBilling={handleUpdateBilling}
                onCancelBilling={handleCancelBilling}
                onRestoreBilling={handleRestoreBilling}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดประวัติการเข้าพัก..." />

            {/* Cancel Confirmation Dialog */}
            <Dialog open={cancelConfirm.open} onClose={() => setCancelConfirm({ open: false, billing: null })}>
                <DialogTitle>ยืนยันการยกเลิกบิล</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        คุณต้องการยกเลิกบิลของห้อง {cancelConfirm.billing?.roomNumber} (ลูกค้า: {cancelConfirm.billing?.guestName}) หรือไม่?
                        <br />
                        <strong>การยกเลิกนี้จะยกเลิก Transaction ที่เกี่ยวข้องด้วย</strong>
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCancelConfirm({ open: false, billing: null })}>
                        ยกเลิก
                    </Button>
                    <Button onClick={confirmCancelBilling} color="error" variant="contained">
                        ยืนยัน
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Restore Confirmation Dialog */}
            <Dialog open={restoreConfirm.open} onClose={() => setRestoreConfirm({ open: false, billing: null })}>
                <DialogTitle>ยืนยันการเรียกคืนบิล</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        คุณต้องการเรียกคืนบิลของห้อง {restoreConfirm.billing?.roomNumber} (ลูกค้า: {restoreConfirm.billing?.guestName}) หรือไม่?
                        <br />
                        <strong>การเรียกคืนนี้จะเรียกคืน Transaction ที่เกี่ยวข้องด้วย</strong>
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setRestoreConfirm({ open: false, billing: null })}>
                        ยกเลิก
                    </Button>
                    <Button onClick={confirmRestoreBilling} color="success" variant="contained">
                        ยืนยัน
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
});

export default StayHistoryController;
