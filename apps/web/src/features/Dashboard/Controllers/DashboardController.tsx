import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { runInAction } from 'mobx';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

// Stores
import {
    dashboardStore,
    roomsStore,
    housekeepingStore,
    roomTransfersStore,
    maintenanceTasksStore,
    checkoutStore
} from '@/stores';
import type { RoomWithDetails, Reservation } from '@/stores';
import type { QuickActionType } from '@/stores/roomManagementStore';
import type { CreateRoomTransferDto, CreateHousekeepingDto, RevenueReportQueryDto, RevenueReportResponseDto } from '@hms/shared';

// Services
import dashboardService from '../Services/dashboardService';
import reportsService from '@/features/Reports/Services/reportsService';
import { roomsController } from '../../FrontDesk/Controllers/RoomsController';
import { reservationService } from '@/features/FrontDesk/Services/reservationService';
import { guestService } from '@/features/FrontDesk/Services/guestService';
import roomTransferService from '@/features/FrontDesk/Services/roomTransferService';
import { maintenanceService, MaintenanceTaskStatus } from '@/features/RoomOperations/Services/maintenanceService';
import { housekeepingService } from '@/features/RoomOperations/Services/housekeepingService';

// Utils & Constants
import { RoomStatus, CleanStatus } from '@hms/shared';
import { tokenStorage } from '@/utils/tokenStorage';
import { startCheckoutSession } from '@/utils/checkoutHelpers';
import { applyHotelCheckinTime, applyHotelCheckoutTime } from '@/utils/hotelTimeHelper';

// Components
import DashboardView from '../Views/DashboardView';
import RoomDetailModal from '@/components/FrontDesk/Rooms/RoomDetailModal';
import TransferRoomDialog from '@/components/FrontDesk/Transfers/TransferRoomDialog';
import MaintenanceFormDialog, { type MaintenanceFormData } from '@/components/RoomOperations/Maintenance/MaintenanceFormDialog';
import ReservationFormDialog, { type ReservationFormData } from '@/components/FrontDesk/Reservations/ReservationFormDialog';
import HousekeepingCreateDialog from '@/components/RoomOperations/Housekeeping/HousekeepingCreateDialog';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';

/**
 * Dashboard Controller
 * จัดการ Business Logic และเชื่อม Service กับ View
 */
const DashboardController: React.FC = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const navigate = useNavigate();

    const { isLoading, run } = useLoadingCounter();

    // Local state
    const [activeTab, setActiveTab] = useState(0);
    const [housekeepingDialog, setHousekeepingDialog] = useState(false);
    const [selectedRoomForHousekeeping, setSelectedRoomForHousekeeping] = useState<RoomWithDetails | null>(null);

    const handleFetchExecutiveReport = useCallback(
        async (query: RevenueReportQueryDto): Promise<RevenueReportResponseDto | null> => {
            try {
                return await reportsService.getRevenueReport(query);
            } catch (error) {
                console.error('Failed to fetch executive report:', error);
                return null;
            }
        },
        []
    );

    /**
     * Refresh all data
     */
    const handleRefresh = useCallback(async () => {
        await run(async () => {
            try {
                // Fetch rooms
                await roomsController.fetchRooms();

                // Fetch stats
                const [checkIns, checkOuts, revenue] = await Promise.all([
                    dashboardService.getTodayCheckIns(),
                    dashboardService.getTodayCheckOuts(),
                    dashboardService.getTodayRevenue()
                ]);

                runInAction(() => {
                    dashboardStore.setStats({
                        checkIns: checkIns.count,
                        checkOuts: checkOuts.count,
                        revenue: revenue.total
                    });
                });
            } catch (error) {
                console.error('Failed to refresh dashboard:', error);
                enqueueSnackbar('ไม่สามารถโหลดข้อมูล Dashboard ได้', { variant: 'error' });
            }
        });
    }, [enqueueSnackbar, run]);

    useEffect(() => {
        handleRefresh();

        // Cleanup
        return () => {
            // Optional: clear filters if needed
        };
    }, [handleRefresh]);

    // ============================================
    // Quick Action Handlers
    // ============================================

    const handleWarmAir = useCallback(async (room: RoomWithDetails) => {
        try {
            await roomsController.updateRoom(room.id, { isReady: !room.isReady });
            if (room.isReady) { enqueueSnackbar('วอร์มแอร์สำเร็จ', { variant: 'success' }); }
            else { enqueueSnackbar('ยกเลิกการวอร์มแอร์สำเร็จ', { variant: 'success' }); }
        } catch (error) {
            console.error('Error warming air:', error);
            enqueueSnackbar('เกิดข้อผิดพลาดในการวอร์มแอร์', { variant: 'error' });
        }
    }, [enqueueSnackbar]);

    const handleCheckin = useCallback((room: RoomWithDetails) => {
        navigate(`/front-desk/checkin?roomId=${room.id}`);
    }, [navigate]);

    const handleEditCheckin = useCallback((room: RoomWithDetails) => {
        navigate(`/front-desk/checkin?guestId=${room.currentGuest?.id}`);
    }, [navigate]);

    const handleCheckout = useCallback(async (room: RoomWithDetails) => {
        const existingSession = checkoutStore.sessionsArray.find(
            session => session.room.id === room.id
        );
        if (existingSession) {
            checkoutStore.setActiveSession(existingSession.id);
        } else {
            await startCheckoutSession(room);
        }
        navigate('/front-desk/checkout');
    }, [navigate]);

    const handleReserve = useCallback((room: RoomWithDetails) => {
        dashboardStore.openReservationDialog(room.id);
    }, []);

    const handleSendMaintenance = useCallback((room: RoomWithDetails) => {
        dashboardStore.openMaintenanceDialog(room.id);
    }, []);

    const handleTransferRoom = useCallback((room: RoomWithDetails) => {
        dashboardStore.openTransferDialog(room.id);
    }, []);

    const handleHousekeeping = useCallback((room: RoomWithDetails) => {
        // Use local state for housekeeping dialog
        setSelectedRoomForHousekeeping(room);
        setHousekeepingDialog(true);
    }, []);

    // ============================================
    // Quick Actions Definition
    // ============================================

    const quickActions = useMemo(() => [
        // Warm Air
        {
            id: 'ready',
            label: 'วอร์มแอร์',
            icon: 'AcUnitIcon',
            color: '#5fdbebff',
            condition: (room: RoomWithDetails) => {
                if (room.isReady) return true;
                if (room.status === RoomStatus.AVAILABLE) {
                    return room.cleanStatus === CleanStatus.CLEAN || room.cleanStatus === CleanStatus.INSPECTED;
                }
                return false;
            },
            action: handleWarmAir
        },
        // Checkin
        {
            id: 'checkin',
            label: 'เช็คอิน',
            icon: 'Login',
            color: 'success',
            condition: (room: RoomWithDetails) => {
                if (room.status === RoomStatus.AVAILABLE) {
                    return room.cleanStatus === CleanStatus.CLEAN || room.cleanStatus === CleanStatus.INSPECTED;
                }
                return false;
            },
            action: handleCheckin
        },
        // Edit Checkin
        {
            id: 'edit_checkin',
            label: 'แก้ไขเช็คอิน',
            icon: 'EditDocument',
            color: '#6ac271ff',
            condition: (room: RoomWithDetails) => room.status === RoomStatus.OCCUPIED,
            action: handleEditCheckin
        },
        // Checkout
        {
            id: 'checkout',
            label: 'เช็คเอาท์',
            icon: 'Logout',
            color: 'error',
            condition: (room: RoomWithDetails) => room.status === RoomStatus.OCCUPIED,
            action: handleCheckout
        },
        // Reserve
        {
            id: 'reserve',
            label: 'จองห้อง',
            icon: 'CalendarToday',
            color: '#3b82f6',
            condition: (room: RoomWithDetails) => {
                if (room.status !== RoomStatus.AVAILABLE) return false;
                return room.cleanStatus === CleanStatus.CLEAN || room.cleanStatus === CleanStatus.INSPECTED;
            },
            action: handleReserve
        },
        // Send Maintenance
        {
            id: 'send_maintenance',
            label: 'แจ้งซ่อม',
            icon: 'Build',
            color: 'warning',
            condition: (room: RoomWithDetails) => room.status !== RoomStatus.MAINTENANCE && room.status !== RoomStatus.OUT_OF_ORDER,
            action: handleSendMaintenance
        },
        // Transfer Room
        {
            id: 'transfer_room',
            label: 'ย้ายห้อง',
            icon: 'SwapHoriz',
            color: 'info',
            condition: (room: RoomWithDetails) => room.status === RoomStatus.OCCUPIED,
            action: handleTransferRoom
        },
        // Housekeeping
        {
            id: 'housekeeping',
            label: 'งานแม่บ้าน',
            icon: 'CleaningServices',
            color: '#c5b2f0ff',
            condition: (room: RoomWithDetails) => {
                if ((room.cleanStatus === CleanStatus.DIRTY ||
                    room.cleanStatus === CleanStatus.CLEANING ||
                    room.status === RoomStatus.MAINTENANCE) && room.previousCleanStatus !== CleanStatus.CLEANING) {
                    return false;
                }
                if (room.status === RoomStatus.OCCUPIED) return true;
                if (room.status === RoomStatus.MAINTENANCE || room.status === RoomStatus.OUT_OF_ORDER) return false;
                if (room.cleanStatus === CleanStatus.CLEANING) return false;
                const hasActiveTask = housekeepingStore.getActiveTaskByRoomId(room.id);
                return !hasActiveTask;
            },
            action: handleHousekeeping
        },
    ], [
        handleWarmAir,
        handleCheckin,
        handleEditCheckin,
        handleCheckout,
        handleReserve,
        handleSendMaintenance,
        handleTransferRoom,
        handleHousekeeping
    ]);

    // ============================================
    // Event Handlers
    // ============================================

    const handleRoomClick = (room: RoomWithDetails) => {
        dashboardStore.setSelectedRoom(room);
        dashboardStore.setShowRoomDetail(true);
    };

    const handleCloseRoomDetail = () => {
        dashboardStore.setShowRoomDetail(false);
        dashboardStore.setSelectedRoom(null);
    };

    const handleActionClick = async (action: QuickActionType, room: RoomWithDetails) => {
        if (action.action) {
            await action.action(room);
        }
    };

    // Dialog Submit Handlers (Maintenance, Transfer, Reservation, Housekeeping)
    // ... (Similar to previous implementation but using dashboardStore for dialog state)

    const handleSubmitMaintenance = async (formData: MaintenanceFormData) => {
        try {
            const newTask = await maintenanceService.create({
                title: formData.title,
                description: formData.description,
                taskType: formData.taskType,
                priority: formData.priority,
                estimatedCost: parseFloat(formData.estimatedCost) || 0,
                assignedToUserId: formData.isExternalContractor ? undefined : (formData.assignedTo || undefined),
                isExternalContractor: formData.isExternalContractor,
                externalContractorName: formData.isExternalContractor ? formData.externalContractorName : undefined,
                hotelId: tokenStorage.getUser()?.hotelId || '',
                roomId: formData.roomId,
                status: MaintenanceTaskStatus.PENDING,
            });
            maintenanceTasksStore.tasks.set(newTask.id, newTask);
            await roomsController.updateRoomStatus(formData.roomId, RoomStatus.MAINTENANCE, 'maintenance');
            enqueueSnackbar('สร้างงานซ่อมบำรุงสำเร็จ', { variant: 'success' });
            await handleRefresh();
            dashboardStore.closeMaintenanceDialog();
        } catch (error) {
            console.error('Failed to create maintenance task:', error);
            enqueueSnackbar('ไม่สามารถสร้างงานซ่อมบำรุงได้', { variant: 'error' });
        }
    };

    const handleSubmitTransfer = async (data: CreateRoomTransferDto) => {
        try {
            const transfer = await roomTransferService.create(data);
            roomTransfersStore.addTransfer(transfer);
            enqueueSnackbar('สร้างรายการย้ายห้องสำเร็จ', { variant: 'success' });
            await handleRefresh();
            dashboardStore.closeTransferDialog();
        } catch (error) {
            console.error('Failed to transfer room:', error);
            enqueueSnackbar('ไม่สามารถสร้างรายการย้ายห้องได้', { variant: 'error' });
        }
    };

    const handleSubmitReservation = async (data: ReservationFormData) => {
        try {
            const hotelId = tokenStorage.getUser()?.hotelId;
            if (!hotelId) throw new Error('No hotel ID');

            const newGuest = await guestService.create({
                hotelId,
                ...data.guest
            });

            const formatDateOnly = (date: Date): string => {
                const y = date.getFullYear();
                const m = String(date.getMonth() + 1).padStart(2, '0');
                const d = String(date.getDate()).padStart(2, '0');
                return `${y}-${m}-${d}`;
            };

            const getLocalDate = (date: Date): Date => {
                const year = date.getFullYear();
                const month = date.getMonth();
                const day = date.getDate();
                return new Date(year, month, day);
            };

            // Calculate checkin/checkout timestamps from form data
            let checkinTime: Date;
            let checkoutTime: Date;

            if (data.billingType === 'daily') {
                checkinTime = getLocalDate(new Date(data.arrivalDate));
                applyHotelCheckinTime(checkinTime);

                checkoutTime = getLocalDate(new Date(data.departureDate));
                applyHotelCheckoutTime(checkoutTime);

                if (checkoutTime <= checkinTime) {
                    checkoutTime = new Date(checkinTime);
                    checkoutTime.setDate(checkoutTime.getDate() + 1);
                    applyHotelCheckoutTime(checkoutTime);
                }
            } else {
                checkinTime = getLocalDate(new Date(data.arrivalDate));
                if (data.checkinTime) {
                    checkinTime.setHours(data.checkinTime.getHours(), data.checkinTime.getMinutes(), 0, 0);
                } else {
                    applyHotelCheckinTime(checkinTime);
                }
                checkoutTime = new Date(checkinTime.getTime() + (data.hours || 3) * 60 * 60 * 1000);
            }

            const finalDepartureDate = data.billingType === 'hourly'
                ? new Date(checkoutTime.getFullYear(), checkoutTime.getMonth(), checkoutTime.getDate())
                : getLocalDate(new Date(data.departureDate));

            const finalArrivalDate = new Date(checkinTime.getFullYear(), checkinTime.getMonth(), checkinTime.getDate());

            await reservationService.create({
                hotelId,
                guestId: newGuest.id,
                roomId: data.roomId,
                arrivalDate: formatDateOnly(finalArrivalDate),
                departureDate: formatDateOnly(finalDepartureDate),
                billingType: data.billingType,
                checkinTime,
                checkoutTime,
                hours: data.hours,
                licensePlate: data.licensePlate,
                note: data.specialRequests,
                depositAmount: data.depositAmount || 0,
            });

            enqueueSnackbar('สร้างการจองสำเร็จ', { variant: 'success' });
            await handleRefresh();
            dashboardStore.closeReservationDialog();
        } catch (error) {
            console.error('Failed to create reservation:', error);
            enqueueSnackbar('ไม่สามารถบันทึกการจองได้', { variant: 'error' });
        }
    };

    const handleSubmitHousekeeping = async (data: CreateHousekeepingDto) => {
        try {
            await housekeepingService.create({
                roomId: data.roomId,
                task: data.task,
                assignedToUserId: data.assignedToUserId || undefined,
                notes: data.notes || undefined,
            });
            enqueueSnackbar('สร้างงานแม่บ้านสำเร็จ', { variant: 'success' });
            await handleRefresh();
            setHousekeepingDialog(false);
            setSelectedRoomForHousekeeping(null);
        } catch (error) {
            console.error('Failed to create housekeeping task:', error);
            enqueueSnackbar('ไม่สามารถสร้างงานแม่บ้านได้', { variant: 'error' });
        }
    };

    return (
        <>
            <LoadingBackdrop open={isLoading} message="กำลังโหลดข้อมูลแดชบอร์ด..." />
            <DashboardView
                rooms={[]} // Not used if filteredRooms is passed
                filteredRooms={dashboardStore.filteredRooms}
                stats={dashboardStore.stats}
                roomStats={dashboardStore.roomStats}
                quickActions={quickActions}
                gridSize={dashboardStore.gridSize}
                statusFilter={dashboardStore.statusFilter}
                roomTypeFilter={dashboardStore.roomTypeFilter}
                searchQuery={dashboardStore.searchQuery}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                onFetchExecutiveReport={handleFetchExecutiveReport}
                onRefresh={handleRefresh}
                onRoomClick={handleRoomClick}
                onActionClick={handleActionClick}
                onSetGridSize={(size) => dashboardStore.setGridSize(size)}
                onSetStatusFilter={(status) => dashboardStore.setStatusFilter(status)}
                onSetRoomTypeFilter={(type) => dashboardStore.setRoomTypeFilter(type)}
                onSetSearchQuery={(query) => dashboardStore.setSearchQuery(query)}
            />

            {/* Dialogs */}
            {dashboardStore.selectedRoom && (
                <RoomDetailModal
                    room={dashboardStore.selectedRoom}
                    open={dashboardStore.showRoomDetail}
                    onClose={handleCloseRoomDetail}
                    quickActions={quickActions}
                    onActionClick={handleActionClick}
                    onRoomUpdated={handleRefresh}
                />
            )}

            {dashboardStore.showMaintenanceDialog && dashboardStore.maintenanceRoomId && (
                <MaintenanceFormDialog
                    open={dashboardStore.showMaintenanceDialog}
                    onClose={() => dashboardStore.closeMaintenanceDialog()}
                    onSubmit={handleSubmitMaintenance}
                    preselectedRoomId={dashboardStore.maintenanceRoomId}
                />
            )}

            {dashboardStore.showTransferDialog && dashboardStore.transferFromRoomId && (
                <TransferRoomDialog
                    open={dashboardStore.showTransferDialog}
                    onClose={() => dashboardStore.closeTransferDialog()}
                    onSubmit={handleSubmitTransfer}
                    preselectedFromRoomId={dashboardStore.transferFromRoomId}
                />
            )}

            {dashboardStore.showReservationDialog && dashboardStore.reservationRoomId && (
                <ReservationFormDialog
                    open={dashboardStore.showReservationDialog}
                    onClose={() => dashboardStore.closeReservationDialog()}
                    onSubmit={handleSubmitReservation}
                    preSelectedRoom={(roomsStore.rooms.find(r => r.id === dashboardStore.reservationRoomId) || null) as Reservation['room'] | null}
                />
            )}

            {housekeepingDialog && selectedRoomForHousekeeping && (
                <HousekeepingCreateDialog
                    open={housekeepingDialog}
                    onClose={() => {
                        setHousekeepingDialog(false);
                        setSelectedRoomForHousekeeping(null);
                    }}
                    onSubmit={handleSubmitHousekeeping}
                    room={selectedRoomForHousekeeping}
                />
            )}
        </>
    );
});

export default DashboardController;
