import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from '@mui/material';
import { roomManagementStore, type QuickActionType } from '@/stores';
import { roomsController } from './RoomsController';
import RoomManagementView from '../Views/RoomManagementView';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import RoomFormDialog from '@/components/FrontDesk/Rooms/RoomFormDialog';
import TransferRoomDialog from '@/components/FrontDesk/Transfers/TransferRoomDialog';
import MaintenanceFormDialog, { type MaintenanceFormData } from '@/components/RoomOperations/Maintenance/MaintenanceFormDialog';
import ReservationFormDialog, { type ReservationFormData } from '@/components/FrontDesk/Reservations/ReservationFormDialog';
import HousekeepingCreateDialog from '@/components/RoomOperations/Housekeeping/HousekeepingCreateDialog';
import type { RoomWithDetails } from '@/stores';
import type { CreateRoomDto, UpdateRoomDto } from '@hms/shared';
import { roomsStore, housekeepingStore } from '@/stores';
import { applyHotelCheckinTime, applyHotelCheckoutTime } from '@/utils/hotelTimeHelper';
import { roomTypesStore } from '@/stores/roomTypesStore';
import { roomTransfersStore } from '@/stores/roomTransfersStore';
import roomTransferService from '../Services/roomTransferService';
import { reservationService } from '../Services/reservationService';
import { guestService } from '../Services/guestService';
import { RoomStatus, CleanStatus } from '@hms/shared';
import { tokenStorage } from '@/utils/tokenStorage';
import { maintenanceService, MaintenanceTaskStatus } from '../../RoomOperations/Services/maintenanceService';
import { maintenanceTasksStore } from '@/stores';
import { housekeepingService } from '../../RoomOperations/Services/housekeepingService';
import { roomsService } from '../Services/roomsService';
import { roomTypesService } from '@/features/Settings/Services/roomTypesService';
import { checkinService } from '../Services/checkinService';
import { reservationsStore } from '@/stores';
import type { Reservation } from '@/stores';
import type { CheckinResponseDto } from '@hms/shared';
import { useLoadingCounter } from '@/utils/useLoadingCounter';


/**
 * Room Management Controller
 * จัดการ Business Logic และเชื่อม Service กับ View
 */
const RoomManagementController: React.FC = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const navigate = useNavigate();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [showRoomForm, setShowRoomForm] = useState(false);
    const [editingRoom, setEditingRoom] = useState<RoomWithDetails | null>(null);
    const [housekeepingDialog, setHousekeepingDialog] = useState(false);
    const [selectedRoomForHousekeeping, setSelectedRoomForHousekeeping] = useState<RoomWithDetails | null>(null);
    const [deleteConfirmDialog, setDeleteConfirmDialog] = useState(false);
    const [roomToDelete, setRoomToDelete] = useState<RoomWithDetails | null>(null);
    const hotelData = tokenStorage.getHotel();

    // Load data on mount and cleanup on unmount
    useEffect(() => {
        handleRefresh();

        // Load room types for form
        roomTypesService.getAll({ page: 1, take: 1000, isAll: false })
            .then(response => {
                roomTypesStore.setRoomTypes(response.data);
            })
            .catch(error => {
                console.error(error);
            });

        // Cleanup: Reset filters when leaving the page
        return () => {
            roomManagementStore.clearFilters();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Auto-refresh based on hotel settings
    useEffect(() => {
        const refreshInterval = hotelData?.roomManagementRefreshInterval;
        if (!refreshInterval || refreshInterval <= 0) {
            return;
        }

        const intervalId = setInterval(() => {
            handleRefresh();
        }, refreshInterval * 1000); // Convert seconds to milliseconds

        return () => {
            clearInterval(intervalId);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hotelData?.roomManagementRefreshInterval]);

    // ============================================
    // Quick Action Handlers
    // ============================================

    const handleWarmAir = useCallback(async (room: RoomWithDetails) => {
        try {
            // Update room isReady to true
            await roomsController.updateRoom(room.id, { isReady: !room.isReady });

            // Show success notification
            if (room.isReady) { enqueueSnackbar('วอร์มแอร์สำเร็จ', { variant: 'success' }); } else {
                enqueueSnackbar('ยกเลิกการวอร์มแอร์สำเร็จ', { variant: 'success' });
            }
        } catch (error) {
            console.error('Error warming air:', error);
            enqueueSnackbar('เกิดข้อผิดพลาดในการวอร์มแอร์', { variant: 'error' });
        }
    }, [enqueueSnackbar]);

    const handleCheckin = useCallback((room: RoomWithDetails) => {
        navigate(`/front-desk/checkin?roomId=${room.id}`);
    }, [navigate]);

    const handleCheckout = useCallback(async (room: RoomWithDetails) => {
        // Import checkoutStore and helper
        const { checkoutStore } = await import('@/stores');
        const { startCheckoutSession } = await import('@/utils/checkoutHelpers');

        // เช็คว่าห้องนี้มีใน checkout sessions แล้วหรือยัง
        const existingSession = checkoutStore.sessionsArray.find(
            session => session.room.id === room.id
        );

        if (existingSession) {
            // ถ้ามีแล้ว ให้ไปหน้า checkout และเลือก tab ห้องนั้น
            checkoutStore.setActiveSession(existingSession.id);
            navigate('/front-desk/checkout');
        } else {
            // ถ้ายังไม่มี ให้เริ่ม checkout session ใหม่
            await startCheckoutSession(room);
            navigate('/front-desk/checkout');
        }
    }, [navigate]);

    const handleReserve = useCallback((room: RoomWithDetails) => {
        roomManagementStore.openReservationDialog(room.id);
    }, []);

    const handleSendMaintenance = useCallback((room: RoomWithDetails) => {
        roomManagementStore.openMaintenanceDialog(room.id);
    }, []);

    const handleTransferRoom = useCallback((room: RoomWithDetails) => {
        roomManagementStore.openTransferDialog(room.id);
    }, []);

    const handleHousekeeping = useCallback((room: RoomWithDetails) => {
        navigate(`/room-operations/housekeeping?roomId=${room.id}`);
    }, [navigate]);

    const handleEditRoom = useCallback((room: RoomWithDetails) => {
        setEditingRoom(room);
        setShowRoomForm(true);
    }, []);

    const handleDeleteRoomClick = useCallback((room: RoomWithDetails) => {
        setRoomToDelete(room);
        setDeleteConfirmDialog(true);
    }, []);

    const handleEditCheckin = useCallback((room: RoomWithDetails) => {
        if (room.currentGuest?.id) {
            navigate(`/front-desk/checkin?guestId=${room.currentGuest.id}`);
        } else {
            navigate(`/front-desk/checkin?roomId=${room.id}`);
        }
    }, [navigate]);

    // ============================================
    // Quick Actions Definition
    // ============================================
    const quickActions = useMemo<QuickActionType[]>(() => [
        // Warm Air
        {
            id: 'ready',
            label: 'วอร์มแอร์',
            icon: 'AcUnitIcon',
            color: '#5fdbebff',
            condition: (room) => {
                if (room.isReady) return true;
                if (room.status === RoomStatus.AVAILABLE) {
                    return room.cleanStatus === 'clean' || room.cleanStatus === 'inspected';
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
            condition: (room) => {
                if (room.status === RoomStatus.AVAILABLE) {
                    return room.cleanStatus === 'clean' || room.cleanStatus === 'inspected';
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
            condition: (room) => room.status === RoomStatus.OCCUPIED,
            action: handleEditCheckin
        },
        // Checkout
        {
            id: 'checkout',
            label: 'เช็คเอาท์',
            icon: 'Logout',
            color: 'error',
            condition: (room) => room.status === RoomStatus.OCCUPIED,
            action: handleCheckout
        },
        // Reserve
        {
            id: 'reserve',
            label: 'จองห้อง',
            icon: 'CalendarToday',
            color: '#3b82f6',
            condition: (room) => {
                if (room.status !== RoomStatus.AVAILABLE) return false;
                return room.cleanStatus === 'clean' || room.cleanStatus === 'inspected';
            },
            action: handleReserve
        },
        // Send Maintenance
        {
            id: 'send_maintenance',
            label: 'แจ้งซ่อม',
            icon: 'Build',
            color: 'warning',
            condition: (room) => room.status !== RoomStatus.MAINTENANCE && room.status !== RoomStatus.OUT_OF_ORDER,
            action: handleSendMaintenance
        },
        // Transfer Room
        {
            id: 'transfer_room',
            label: 'ย้ายห้อง',
            icon: 'SwapHoriz',
            color: 'info',
            condition: (room) => room.status === RoomStatus.OCCUPIED,
            action: handleTransferRoom
        },
        // Housekeeping
        {
            id: 'housekeeping',
            label: 'งานแม่บ้าน',
            icon: 'CleaningServices',
            color: '#4badc8ff',
            condition: (room) => {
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
        // Edit Room
        {
            id: 'edit_room',
            label: 'แก้ไขข้อมูลห้อง',
            icon: 'Edit',
            color: '#9333ea',
            condition: () => true,
            action: handleEditRoom
        },
        // Delete Room
        {
            id: 'delete_room',
            label: 'ลบห้อง',
            icon: 'Delete',
            color: 'error',
            condition: (room) => room.status !== RoomStatus.OCCUPIED,
            action: handleDeleteRoomClick
        },
    ], [
        handleWarmAir,
        handleCheckin,
        handleEditCheckin,
        handleCheckout,
        handleReserve,
        handleSendMaintenance,
        handleTransferRoom,
        handleHousekeeping,
        handleEditRoom,
        handleDeleteRoomClick
    ]);

    /**
     * Refresh room data
     */
    const handleRefresh = async () => {
        await runPageLoad(async () => {
            try {
                await roomsController.fetchRooms();
            } catch {
                enqueueSnackbar('ไม่สามารถโหลดข้อมูลห้องพักได้', { variant: 'error' });
            }
        });
    };

    /**
     * Handle room click (open detail)
     */
    const handleRoomClick = (room: RoomWithDetails) => {
        roomManagementStore.openRoomDetail(room);
    };

    /**
     * Handle action click
     */
    const handleActionClick = async (action: QuickActionType, room: RoomWithDetails) => {
        try {
            await action.action(room);
        } catch (error) {
            console.error('Action error:', error);
            enqueueSnackbar('ไม่สามารถดำเนินการได้', { variant: 'error' });
        }
    };

    /**
     * Close room detail modal
     */
    const handleCloseRoomDetail = () => {
        roomManagementStore.closeRoomDetail();
    };

    /**
     * Open create room form
     */
    const handleCreateRoom = () => {
        setEditingRoom(null);
        setShowRoomForm(true);
    };

    /**
     * Close room form
     */
    const handleCloseRoomForm = () => {
        setShowRoomForm(false);
        setEditingRoom(null);
    };

    /**
     * Submit room form (create or update)
     */
    const handleSubmitRoom = async (data: CreateRoomDto | UpdateRoomDto) => {
        try {
            if (editingRoom) {
                // Update existing room
                await roomsController.updateRoom(editingRoom.id, data as UpdateRoomDto);
                enqueueSnackbar('อัปเดตข้อมูลห้องสำเร็จ', { variant: 'success' });
            } else {
                // Create new room
                await roomsController.createRoom(data as CreateRoomDto);
                enqueueSnackbar('เพิ่มห้องใหม่สำเร็จ', { variant: 'success' });
            }
            handleCloseRoomForm();
            await handleRefresh();
        } catch (error: unknown) {
            console.error('Failed to save room:', error);
            // Check if it's a duplicate room number error
            const errorMessage = (error as { response?: { data?: { message?: string; }; }; message?: string; })?.response?.data?.message || (error as Error)?.message;
            if (errorMessage && errorMessage.includes('มีอยู่ในระบบแล้ว')) {
                enqueueSnackbar(errorMessage, { variant: 'error' });
            } else {
                enqueueSnackbar('ไม่สามารถบันทึกข้อมูลห้องได้', { variant: 'error' });
            }
            throw error; // Re-throw to prevent dialog from closing
        }
    };

    /**
     * Close maintenance dialog
     */
    const handleCloseMaintenanceDialog = () => {
        roomManagementStore.closeMaintenanceDialog();
    };

    /**
     * Submit maintenance form
     */
    const handleSubmitMaintenance = async (formData: MaintenanceFormData) => {
        try {
            const user = tokenStorage.getUser();
            if (!user?.hotelId) {
                enqueueSnackbar('ไม่พบข้อมูลโรงแรม (Hotel ID)', { variant: 'error' });
                return;
            }

            // Create maintenance task
            const newTask = await maintenanceService.create({
                title: formData.title,
                description: formData.description,
                taskType: formData.taskType,
                priority: formData.priority,
                estimatedCost: parseFloat(formData.estimatedCost) || 0,
                assignedToUserId: formData.isExternalContractor ? undefined : (formData.assignedTo || undefined),
                isExternalContractor: formData.isExternalContractor,
                externalContractorName: formData.isExternalContractor ? formData.externalContractorName : undefined,
                hotelId: user.hotelId,
                roomId: formData.roomId,
                status: MaintenanceTaskStatus.PENDING,
            });
            maintenanceTasksStore.tasks.set(newTask.id, newTask);

            // Update room status to MAINTENANCE
            await roomsController.updateRoomStatus(formData.roomId, RoomStatus.MAINTENANCE, '');

            enqueueSnackbar('สร้างงานซ่อมบำรุงสำเร็จและอัปเดตสถานะห้องเป็นซ่อมบำรุง', { variant: 'success' });

            // Refresh data
            await handleRefresh();
            const response = await maintenanceService.getAll({ limit: 1000 });
            maintenanceTasksStore.tasks.clear();
            response.data.forEach(task => maintenanceTasksStore.tasks.set(task.id, task));
        } catch (error) {
            console.error('Failed to create maintenance task:', error);
            enqueueSnackbar(
                error instanceof Error ? error.message : 'ไม่สามารถสร้างงานซ่อมบำรุงได้',
                { variant: 'error' }
            );
        }
    };

    /**
     * Close transfer dialog
     */
    const handleCloseTransferDialog = () => {
        roomManagementStore.closeTransferDialog();
    };

    /**
     * Submit transfer form
     */
    const handleSubmitTransfer = async (data: {
        fromRoomId: string;
        toRoomId: string;
        guestName?: string;
        guestPhone?: string;
        reason?: string;
        createHousekeepingTask?: boolean;
    }) => {
        try {
            // Create room transfer via service
            const transfer = await roomTransferService.create(data);
            roomTransfersStore.addTransfer(transfer);

            enqueueSnackbar('สร้างรายการย้ายห้องสำเร็จ', { variant: 'success' });

            // Refresh data
            await handleRefresh();
        } catch (error) {
            console.error('Failed to transfer room:', error);
            const message = error && typeof error === 'object' && 'response' in error
                ? ((error as { response?: { data?: { message?: string; }; }; }).response?.data?.message || 'ไม่สามารถสร้างรายการย้ายห้องได้')
                : 'ไม่สามารถสร้างรายการย้ายห้องได้';
            enqueueSnackbar(message, { variant: 'error' });
            throw error; // Re-throw to prevent dialog from closing
        }
    };

    /**
     * Close reservation dialog
     */
    const handleCloseReservationDialog = () => {
        roomManagementStore.closeReservationDialog();
    };

    /**
     * Submit reservation form
     */
    const handleSubmitReservation = async (data: ReservationFormData) => {
        try {
            // Get hotelId from logged-in user
            const hotelId = tokenStorage.getUser()?.hotelId;
            if (!hotelId) {
                enqueueSnackbar('ไม่พบข้อมูล Hotel ID', { variant: 'error' });
                return;
            }

            // Create new guest first
            const newGuest = await guestService.create({
                hotelId,
                name: data.guest.name,
                phone: data.guest.phone,
                email: data.guest.email,
                citizenId: data.guest.citizenId,
                companyName: data.guest.companyName,
                taxId: data.guest.taxId,
                address: data.guest.address,
                subDistrict: data.guest.subDistrict,
                district: data.guest.district,
                province: data.guest.province,
                zipCode: data.guest.zipCode,
                isTaxInvoiceRequired: data.guest.isTaxInvoiceRequired,
            });

            // Calculate checkinTime and checkoutTime based on billingType
            // Helper: Get local date components to avoid timezone issues
            const getLocalDate = (date: Date): Date => {
                const year = date.getFullYear();
                const month = date.getMonth();
                const day = date.getDate();
                return new Date(year, month, day);
            };

            let checkinTime: Date;
            let checkoutTime: Date;

            if (data.billingType === 'daily') {
                // Daily: hotel's default times
                checkinTime = getLocalDate(new Date(data.arrivalDate));
                applyHotelCheckinTime(checkinTime);

                checkoutTime = getLocalDate(new Date(data.departureDate));
                applyHotelCheckoutTime(checkoutTime);

                // Ensure checkout is after checkin
                if (checkoutTime <= checkinTime) {
                    checkoutTime = new Date(checkinTime);
                    checkoutTime.setDate(checkoutTime.getDate() + 1);
                    applyHotelCheckoutTime(checkoutTime);
                }
            } else {
                // Hourly: use startTime + hours
                checkinTime = getLocalDate(new Date(data.arrivalDate));
                if (data.startTime) {
                    // Extract only hours and minutes from startTime (ignore date part)
                    checkinTime.setHours(data.startTime.getHours(), data.startTime.getMinutes(), 0, 0);
                } else {
                    // Fallback to hotel's default check-in time if no startTime
                    applyHotelCheckinTime(checkinTime);
                }
                // Calculate checkout time by adding hours
                checkoutTime = new Date(checkinTime.getTime() + (data.hours || 3) * 60 * 60 * 1000);
            }

            // Calculate correct departureDate from checkoutTime (for hourly bookings that may cross days)
            const finalDepartureDate = data.billingType === 'hourly'
                ? new Date(checkoutTime.getFullYear(), checkoutTime.getMonth(), checkoutTime.getDate())
                : getLocalDate(new Date(data.departureDate));

            // Use checkinTime's date as arrivalDate to avoid timezone issues
            const finalArrivalDate = new Date(checkinTime.getFullYear(), checkinTime.getMonth(), checkinTime.getDate());

            const formatDateOnly = (date: Date): string => {
                const y = date.getFullYear();
                const m = String(date.getMonth() + 1).padStart(2, '0');
                const d = String(date.getDate()).padStart(2, '0');
                return `${y}-${m}-${d}`;
            };

            // Create new reservation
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

            // Refresh data
            await handleRefresh();
        } catch (error) {
            console.error('Failed to create reservation:', error);
            // Extract error message from API response
            const errorMessage = error && typeof error === 'object' && 'response' in error
                ? ((error as { response?: { data?: { message?: string; }; }; }).response?.data?.message || 'ไม่สามารถบันทึกการจองได้')
                : 'ไม่สามารถบันทึกการจองได้';
            enqueueSnackbar(errorMessage, { variant: 'error' });
            throw error;
        }
    };

    /**
     * Close housekeeping dialog
     */
    const handleCloseHousekeepingDialog = () => {
        setHousekeepingDialog(false);
        setSelectedRoomForHousekeeping(null);
    };

    /**
     * Submit housekeeping form
     */
    const handleSubmitHousekeeping = async (data: {
        roomId: string;
        task: 'cleaning' | 'deep_clean';
        assignedToUserId: string;
        notes: string;
    }) => {
        try {
            await housekeepingService.create({
                roomId: data.roomId,
                task: data.task,
                assignedToUserId: data.assignedToUserId || undefined,
                notes: data.notes || undefined,
            });

            enqueueSnackbar('สร้างงานแม่บ้านสำเร็จ', { variant: 'success' });

            // Refresh data
            await handleRefresh();
        } catch (error) {
            console.error('Failed to create housekeeping task:', error);
            enqueueSnackbar('ไม่สามารถสร้างงานแม่บ้านได้', { variant: 'error' });
            throw error;
        }
    };

    /**
     * Handle delete room confirmation
     */
    const handleDeleteRoom = async () => {
        if (!roomToDelete) return;

        try {
            await roomsService.delete(roomToDelete.id);
            enqueueSnackbar(`ลบห้อง ${roomToDelete.number} สำเร็จ`, { variant: 'success' });
            setDeleteConfirmDialog(false);
            setRoomToDelete(null);
            await handleRefresh();
        } catch (error: unknown) {
            console.error('Failed to delete room:', error);
            const errorMessage = (error as { response?: { data?: { message?: string; }; }; })?.response?.data?.message;
            if (errorMessage) {
                enqueueSnackbar(errorMessage, { variant: 'error' });
            } else {
                enqueueSnackbar('ไม่สามารถลบห้องได้', { variant: 'error' });
            }
        }
    };

    /**
     * Handle cancel delete
     */
    const handleCancelDelete = () => {
        setDeleteConfirmDialog(false);
        setRoomToDelete(null);
    };

    /**
     * Fetch reservations and map to store
     */
    const handleFetchReservations = async () => {
        const response = await reservationService.getAll({ take: 1000, isAll: false });
        const reservations = response.data.map((r): Reservation => ({
            id: r.id,
            bookingNumber: r.bookingNumber,
            hotelId: r.hotelId,
            guestId: r.guestId,
            roomId: r.roomId,
            guest: r.guest,
            room: r.room,
            numberOfGuests: r.numberOfGuests || 1,
            arrivalDate: new Date(r.arrivalDate),
            departureDate: new Date(r.departureDate),
            nights: Math.ceil((new Date(r.departureDate).getTime() - new Date(r.arrivalDate).getTime()) / (1000 * 60 * 60 * 24)),
            billingType: r.billingType,
            checkinTime: new Date(r.checkinTime || r.arrivalDate),
            checkoutTime: new Date(r.checkoutTime || r.departureDate),
            hours: r.hours,
            status: r.status as import('@hms/shared').ReservationStatus,
            bookingDate: new Date(r.createdAt),
            totalAmount: 0,
            depositAmount: r.depositAmount || 0,
            depositPaid: (r.depositAmount || 0) > 0,
            roomPrice: r.roomPrice,
            paymentMethod: r.paymentMethod,
            licensePlate: r.licensePlate,
            specialRequests: r.specialRequests,
            note: r.note,
            createdAt: new Date(r.createdAt),
            updatedAt: new Date(r.updatedAt),
        }));
        reservationsStore.setReservations(reservations);
    };

    /**
     * Fetch checkins
     */
    const handleFetchCheckins = async (): Promise<CheckinResponseDto[]> => {
        const checkinsData = await checkinService.list({ limit: 1000 });
        return checkinsData?.data || [];
    };

    return (
        <>
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลห้องพัก..." />
            <RoomManagementView
                // Data from store
                rooms={roomManagementStore.rooms}
                filteredRooms={roomManagementStore.filteredRooms}
                roomStats={roomManagementStore.roomStats}
                selectedRoom={roomManagementStore.selectedRoom}
                showRoomDetail={roomManagementStore.showRoomDetail}
                quickActions={quickActions}
                // UI State
                gridSize={roomManagementStore.gridSize}
                statusFilter={roomManagementStore.statusFilter}
                roomTypeFilter={roomManagementStore.roomTypeFilter}
                searchQuery={roomManagementStore.searchQuery}
                // Handlers
                onRefresh={handleRefresh}
                onRoomClick={handleRoomClick}
                onActionClick={handleActionClick}
                onCloseRoomDetail={handleCloseRoomDetail}
                onSetGridSize={roomManagementStore.setGridSize.bind(roomManagementStore)}
                onSetStatusFilter={roomManagementStore.setStatusFilter.bind(roomManagementStore)}
                onSetRoomTypeFilter={roomManagementStore.setRoomTypeFilter.bind(roomManagementStore)}
                onSetSearchQuery={roomManagementStore.setSearchQuery.bind(roomManagementStore)}
                onCreateRoom={handleCreateRoom}
                // Calendar callbacks
                onFetchReservations={handleFetchReservations}
                onFetchCheckins={handleFetchCheckins}
            />

            {/* Room Form Dialog */}
            <RoomFormDialog
                open={showRoomForm}
                room={editingRoom}
                roomTypes={roomTypesStore.roomTypes}
                onClose={handleCloseRoomForm}
                onSubmit={handleSubmitRoom}
            />

            {/* Maintenance Form Dialog */}
            <MaintenanceFormDialog
                open={roomManagementStore.showMaintenanceDialog}
                onClose={handleCloseMaintenanceDialog}
                onSubmit={handleSubmitMaintenance}
                preselectedRoomId={roomManagementStore.maintenanceRoomId || undefined}
            />

            {/* Transfer Room Dialog */}
            <TransferRoomDialog
                open={roomManagementStore.showTransferDialog}
                onClose={handleCloseTransferDialog}
                onSubmit={handleSubmitTransfer}
                preselectedFromRoomId={roomManagementStore.transferFromRoomId || undefined}
            />

            {/* Reservation Form Dialog */}
            <ReservationFormDialog
                open={roomManagementStore.showReservationDialog}
                onClose={handleCloseReservationDialog}
                onSubmit={handleSubmitReservation}
                preSelectedRoom={(roomManagementStore.reservationRoomId
                    ? roomsStore.rooms.find(r => r.id === roomManagementStore.reservationRoomId) || null
                    : null) as Reservation['room'] | null
                }
            />

            {/* Housekeeping Create Dialog */}
            <HousekeepingCreateDialog
                open={housekeepingDialog}
                room={selectedRoomForHousekeeping}
                onClose={handleCloseHousekeepingDialog}
                onSubmit={handleSubmitHousekeeping}
            />

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={deleteConfirmDialog}
                onClose={handleCancelDelete}
            >
                <DialogTitle>ยืนยันการลบห้อง</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        คุณต้องการลบห้อง <strong>{roomToDelete?.number}</strong> ใช่หรือไม่?
                        <br />
                        <br />
                        การลบห้องจะไม่ลบข้อมูลประวัติการจอง เช็คอิน และรายการอื่นๆ ที่เกี่ยวข้อง
                        แต่ห้องจะไม่แสดงในระบบอีกต่อไป
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCancelDelete}>
                        ยกเลิก
                    </Button>
                    <Button onClick={handleDeleteRoom} color="error" variant="contained">
                        ลบห้อง
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
});

export default RoomManagementController;
