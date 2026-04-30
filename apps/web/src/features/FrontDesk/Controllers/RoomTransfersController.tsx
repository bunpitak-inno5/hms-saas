import React, { useCallback, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useSnackbar } from 'notistack';
import { roomTransfersStore } from '@/stores/roomTransfersStore';
import { roomsStore } from '@/stores';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import TransferRoomDialog from '@/components/FrontDesk/Transfers/TransferRoomDialog';
import RoomTransferDetailDialog from '@/components/FrontDesk/Transfers/RoomTransferDetailDialog';
import type { PageDto, RoomTransferPageOptionsDto, RoomTransferResponseDto } from '@hms/shared';
import RoomTransfersView from '../Views/RoomTransfersView';
import roomTransferService from '../Services/roomTransferService';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const RoomTransfersController: React.FC = observer(() => {
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [detailDialogOpen, setDetailDialogOpen] = useState(false);
    const [selectedTransfer, setSelectedTransfer] = useState<RoomTransferResponseDto | null>(null);
    const [selectedTransferForEdit, setSelectedTransferForEdit] = useState<RoomTransferResponseDto | null>(null);
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();

    const handleViewTransfer = (transfer: RoomTransferResponseDto) => {
        setSelectedTransfer(transfer);
        setDetailDialogOpen(true);
    };

    const handleDetailDialogClose = () => {
        setDetailDialogOpen(false);
        setSelectedTransfer(null);
    };

    const handleApproveFromDialog = async (id: string) => {
        if (selectedTransfer && selectedTransfer.id === id) {
            await handleApprove(selectedTransfer);
            handleDetailDialogClose();
        }
    };

    const handleRejectFromDialog = async (id: string) => {
        await handleReject(id);
        handleDetailDialogClose();
    };

    const handleCreateClick = () => {
        setSelectedTransferForEdit(null);
        setDialogOpen(true);
    };

    const handleEdit = (transfer: RoomTransferResponseDto) => {
        setSelectedTransferForEdit(transfer);
        setDialogOpen(true);
    };

    const handleDialogClose = () => {
        setDialogOpen(false);
        setSelectedTransferForEdit(null);
    };

    const handleCreateOrUpdateTransfer = async (data: {
        fromRoomId: string;
        toRoomId: string;
        guestName?: string;
        guestPhone?: string;
        reason?: string;
        createHousekeepingTask?: boolean;
    }) => {
        return runPageLoad(async () => {
            try {
                if (selectedTransferForEdit) {
                    const transfer = await roomTransferService.update(selectedTransferForEdit.id, data);
                    roomTransfersStore.updateTransfer(selectedTransferForEdit.id, transfer);
                    enqueueSnackbar('แก้ไขรายการย้ายห้องสำเร็จ', { variant: 'success' });
                } else {
                    const transfer = await roomTransferService.create(data);
                    roomTransfersStore.addTransfer(transfer);
                    enqueueSnackbar('สร้างรายการย้ายห้องสำเร็จ', { variant: 'success' });
                }
                setRefreshTrigger(prev => prev + 1);
                setDialogOpen(false);
                setSelectedTransferForEdit(null);
            } catch (error: unknown) {
                const action = selectedTransferForEdit ? 'แก้ไข' : 'สร้าง';
                const message = getErrorMessage(error, `ไม่สามารถ${action}รายการย้ายห้องได้`);
                enqueueSnackbar(message, { variant: 'error' });
                throw error;
            }
        });
    };

    const handleApprove = async (transfer: RoomTransferResponseDto) => {
        return runPageLoad(async () => {
            try {
                // Check if target room is available and clean
                // We try to find it in the store, if not found we proceed and let backend validate
                const targetRoom = roomsStore.rooms.find(r => r.id === transfer.toRoomId);

                if (targetRoom) {
                    if (targetRoom.status !== 'available') {
                        enqueueSnackbar('ไม่สามารถอนุมัติได้ ห้องปลายทางไม่ว่าง (มีแขกอยู่หรือกำลังซ่อมบำรุง)', {
                            variant: 'warning',
                            autoHideDuration: 5000,
                        });
                        return;
                    }

                    const cleanStatus = targetRoom.cleanStatus?.toLowerCase();
                    if (cleanStatus !== 'clean') {
                        enqueueSnackbar('ไม่สามารถอนุมัติได้ ห้องปลายทางยังไม่สะอาด (รอทำความสะอาดหรือกำลังทำความสะอาด)', {
                            variant: 'warning',
                            autoHideDuration: 5000,
                        });
                        return;
                    }
                }

                await roomTransferService.approve(transfer.id);
                setRefreshTrigger(prev => prev + 1);
                enqueueSnackbar('อนุมัติการย้ายห้องสำเร็จ', { variant: 'success' });
            } catch (error: unknown) {
                const message = getErrorMessage(error, 'ไม่สามารถอนุมัติการย้ายห้องได้');
                enqueueSnackbar(message, { variant: 'error' });
            }
        });
    };

    const handleReject = async (id: string) => {
        return runPageLoad(async () => {
            try {
                await roomTransferService.reject(id);
                setRefreshTrigger(prev => prev + 1);
                enqueueSnackbar('ปฏิเสธการย้ายห้องสำเร็จ', { variant: 'success' });
            } catch (error: unknown) {
                const message = getErrorMessage(error, 'ไม่สามารถปฏิเสธการย้ายห้องได้');
                enqueueSnackbar(message, { variant: 'error' });
            }
        });
    };

    const handleFetchData = useCallback(
        (options: Omit<RoomTransferPageOptionsDto, 'skip'>): Promise<PageDto<RoomTransferResponseDto>> => {
            return runPageLoad(async () => {
                return roomTransferService.getAll(options);
            });
        },
        [runPageLoad]
    );

    const handleFetchStats = useCallback(
        (
            startDateIso?: string,
            endDateIso?: string,
        ): Promise<{ pending: number; completed: number; rejected: number; }> => {
            return runPageLoad(async () => {
                return roomTransferService.getStats(startDateIso, endDateIso);
            });
        },
        [runPageLoad]
    );

    const getErrorMessage = (error: unknown, defaultMessage: string): string => {
        if (error && typeof error === 'object' && 'response' in error) {
            const response = (error as { response?: { data?: { message?: string; }; }; }).response;
            return response?.data?.message || defaultMessage;
        }
        return defaultMessage;
    };

    return (
        <>
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลการย้ายห้อง..." />
            <RoomTransfersView
                refreshTrigger={refreshTrigger}
                onCreateClick={handleCreateClick}
                onViewTransfer={handleViewTransfer}
                onEdit={handleEdit}
                onFetchData={handleFetchData}
                onFetchStats={handleFetchStats}
            />
            <TransferRoomDialog
                open={dialogOpen}
                onClose={handleDialogClose}
                onSubmit={handleCreateOrUpdateTransfer}
                initialData={selectedTransferForEdit || undefined}
            />
            <RoomTransferDetailDialog
                open={detailDialogOpen}
                transfer={selectedTransfer}
                onClose={handleDetailDialogClose}
                onApprove={handleApproveFromDialog}
                onReject={handleRejectFromDialog}
            />
        </>
    );
});

export default RoomTransfersController;
