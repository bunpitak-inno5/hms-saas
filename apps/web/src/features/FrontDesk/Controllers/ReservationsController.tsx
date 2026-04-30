import { useEffect, useState, useCallback } from 'react';
import { observer } from 'mobx-react-lite';
import { useSnackbar } from 'notistack';
import { reservationService } from '../Services/reservationService';
import { roomsController } from './RoomsController';
import { ReservationsView } from '../Views/ReservationsView';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';
import { ReservationDetailDialog } from '@/components/FrontDesk/Reservations/ReservationDetailDialog';
import ReservationFormDialog, {
    type ReservationFormData,
} from '@/components/FrontDesk/Reservations/ReservationFormDialog';
import type { Reservation } from '@/stores';
import { applyHotelCheckinTime, applyHotelCheckoutTime } from '@/utils/hotelTimeHelper';
import { roomsStore, reservationsStore } from '@/stores';
import { guestService } from '../Services/guestService';
import { tokenStorage } from '@/utils/tokenStorage';
import type { ReservationResponseDto, GuestResponseDto, ReservationPageOptionsDto, PageDto } from '@hms/shared';
import { ReservationStatus } from '@hms/shared';

/**
 * Format date to YYYY-MM-DD string to avoid timezone issues
 */
const formatDateOnly = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

/**
 * Reservations Controller
 * จัดการ Business Logic และเชื่อม Service กับ View
 */
export const ReservationsController = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [formDialogOpen, setFormDialogOpen] = useState(false);
    const [detailDialogOpen, setDetailDialogOpen] = useState(false);
    const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(
        null
    );
    const [isEditMode, setIsEditMode] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Load data on mount
    useEffect(() => {
        void runPageLoad(async () => {
            // Load rooms
            await roomsController.fetchRooms().catch(() => {
                enqueueSnackbar('ไม่สามารถโหลดข้อมูลห้องพักได้', { variant: 'error' });
            });
        });
    }, [enqueueSnackbar, runPageLoad]);

    // Check if form should be opened when preSelectedRoom is set (from room management navigation)
    const preSelectedRoom = reservationsStore.preSelectedRoom;
    const showFormFromService = reservationsStore.showFormDialog;

    useEffect(() => {
        if (preSelectedRoom && showFormFromService) {
            setFormDialogOpen(true);
        }
    }, [preSelectedRoom, showFormFromService]);

    /**
     * Map API DTO to Reservation Model
     */
    const mapDtoToModel = useCallback((apiReservation: ReservationResponseDto): Reservation => {
        // Use guest from API if available
        const guest: GuestResponseDto = apiReservation.guest ? {
            ...apiReservation.guest,
            phone: apiReservation.guest.phone || '',
            hotelId: 'hotelId' in apiReservation.guest ? apiReservation.guest.hotelId : '',
            createdAt: 'createdAt' in apiReservation.guest ? apiReservation.guest.createdAt : new Date(),
            updatedAt: 'updatedAt' in apiReservation.guest ? apiReservation.guest.updatedAt : new Date(),
        } as GuestResponseDto : {
            id: apiReservation.guestId,
            name: 'Guest',
            phone: '',
            hotelId: '',
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        // Use room from API directly (already in correct DTO format)
        const room: Reservation['room'] = apiReservation.room || {
            id: apiReservation.roomId,
            number: 'Unknown',
            roomTypeId: '',
            floor: 0,
            status: 'available' as const,
            cleanStatus: 'clean' as const,
            isReady: false,
            createdAt: new Date(),
            updatedAt: new Date(),
        } as Reservation['room'];

        const nights = Math.ceil(
            (new Date(apiReservation.departureDate).getTime() -
                new Date(apiReservation.arrivalDate).getTime()) /
            (1000 * 60 * 60 * 24)
        );

        // Map status string to enum
        const statusMap: Record<string, ReservationStatus> = {
            'confirmed': ReservationStatus.CONFIRMED,
            'checked_in': ReservationStatus.CHECKED_IN,
            'checked_out': ReservationStatus.CHECKED_OUT,
            'cancelled': ReservationStatus.CANCELLED,
            'pending': ReservationStatus.PENDING,
            'no_show': ReservationStatus.NO_SHOW,
        };

        return {
            id: apiReservation.id,
            bookingNumber: apiReservation.bookingNumber || `RES-${apiReservation.id.slice(0, 8)}`,
            hotelId: apiReservation.hotelId,
            guestId: apiReservation.guestId,
            roomId: apiReservation.roomId,
            guest,
            numberOfGuests: apiReservation.numberOfGuests || 1,
            room,
            arrivalDate: new Date(apiReservation.arrivalDate),
            departureDate: new Date(apiReservation.departureDate),
            nights,
            billingType: apiReservation.billingType || 'daily',
            checkinTime: new Date(apiReservation.checkinTime || apiReservation.arrivalDate),
            checkoutTime: new Date(apiReservation.checkoutTime || apiReservation.departureDate),
            hours: apiReservation.hours,
            status: statusMap[apiReservation.status] || ReservationStatus.PENDING,
            note: apiReservation.note,
            bookingDate: new Date(apiReservation.createdAt),
            totalAmount: nights * (room?.roomType?.basePrice || 0),
            depositAmount: apiReservation.depositAmount || 0,
            depositPaid: (apiReservation.depositAmount || 0) > 0,
            licensePlate: apiReservation.licensePlate,
            specialRequests: apiReservation.note,
            createdAt: new Date(apiReservation.createdAt),
            updatedAt: new Date(apiReservation.updatedAt),
            paymentMethod: apiReservation.paymentMethod,
            roomPrice: apiReservation.roomPrice,
        };
    }, []);

    /**
     * Fetch reservations with filters
     */
    const handleFetchData = useCallback(async (pageOptions: ReservationPageOptionsDto): Promise<PageDto<ReservationResponseDto>> => {
        return await runPageLoad(() => reservationService.getAll(pageOptions));
    }, [runPageLoad]);

    /**
     * Fetch statistics
     */
    const handleFetchStats = useCallback(async (startDate?: string, endDate?: string) => {
        return await runPageLoad(() => reservationService.getStats(startDate, endDate));
    }, [runPageLoad]);

    /**
     * Open create reservation form
     */
    const handleCreateReservation = () => {
        setSelectedReservation(null);
        setIsEditMode(false);
        setFormDialogOpen(true);
    };

    /**
     * Open edit reservation form
     */
    const handleEditReservation = (reservationDto: ReservationResponseDto) => {
        const reservation = mapDtoToModel(reservationDto);
        setSelectedReservation(reservation);
        setIsEditMode(true);
        setDetailDialogOpen(false);
        setFormDialogOpen(true);
    };

    /**
     * Open detail dialog
     */
    const handleViewReservation = (reservationDto: ReservationResponseDto) => {
        const reservation = mapDtoToModel(reservationDto);
        setSelectedReservation(reservation);
        setDetailDialogOpen(true);
    };

    /**
     * Close form dialog
     */
    const handleCloseForm = () => {
        setFormDialogOpen(false);
        setSelectedReservation(null);
        setIsEditMode(false);
        reservationsStore.closeFormDialog(); // This will also clear preSelectedRoom
    };

    /**
     * Close detail dialog
     */
    const handleCloseDetail = () => {
        setDetailDialogOpen(false);
        setSelectedReservation(null);
    };

    /**
     * Submit reservation form
     */
    const handleSubmitForm = async (data: ReservationFormData) => {
        try {
            // Get hotelId from logged-in user
            const hotelId = tokenStorage.getUser()?.hotelId;
            if (!hotelId) {
                enqueueSnackbar('ไม่พบข้อมูล Hotel ID', { variant: 'error' });
                return;
            }

            // Find room details from roomsStore
            const room = roomsStore.rooms.find(r => r.id === data.roomId);
            if (!room) {
                enqueueSnackbar('ไม่พบข้อมูลห้องพัก', { variant: 'error' });
                return;
            }

            if (isEditMode && selectedReservation) {
                // Update existing reservation
                await reservationService.update(selectedReservation.id, {
                    ...data,
                    roomId: data.roomId,
                    arrivalDate: formatDateOnly(data.arrivalDate),
                    departureDate: formatDateOnly(data.departureDate),
                    status: selectedReservation.status,
                    licensePlate: data.licensePlate,
                    note: data.specialRequests,
                    depositAmount: data.depositAmount,
                    paymentMethod: data.paymentMethod,
                    roomPrice: data.roomPrice,
                });

                // Update guest information
                if (selectedReservation.guest?.id) {
                    await guestService.update(selectedReservation.guest.id, {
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
                }

                enqueueSnackbar('แก้ไขการจองสำเร็จ', { variant: 'success' });
            } else {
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
                const getLocalDate = (date: Date): Date => {
                    const year = date.getFullYear();
                    const month = date.getMonth();
                    const day = date.getDate();
                    return new Date(year, month, day);
                };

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
                    paymentMethod: data.paymentMethod,
                    roomPrice: data.roomPrice,
                    numberOfGuests: data.numberOfGuests,
                });

                enqueueSnackbar('สร้างการจองสำเร็จ', { variant: 'success' });
            }

            handleCloseForm();
            // Refresh data after successful submission
            setRefreshTrigger(prev => prev + 1);
        } catch (error) {
            console.error('Failed to submit reservation:', error);
            const errorMessage = (error as { response?: { data?: { message?: string; }; }; })?.response?.data?.message || 'ไม่สามารถบันทึกการจองได้';
            enqueueSnackbar(errorMessage, { variant: 'error' });
            throw error;
        }
    };

    /**
     * Confirm reservation
     */
    const handleConfirmReservation = async (id: string) => {
        try {
            // Call API to update reservation status
            await reservationService.update(id, {
                status: ReservationStatus.CONFIRMED,
            });

            // Update store
            reservationsStore.updateReservation(id, {
                status: ReservationStatus.CONFIRMED,
            });

            enqueueSnackbar('ยืนยันการจองสำเร็จ ', {
                variant: 'success',
                autoHideDuration: 5000,
            });
            // Refresh data to show updated status
            setRefreshTrigger(prev => prev + 1);

            // Update selected reservation status locally if open
            if (selectedReservation && selectedReservation.id === id) {
                setSelectedReservation({
                    ...selectedReservation,
                    status: ReservationStatus.CONFIRMED
                });
            }
        } catch (error) {
            console.error('❌ Failed to confirm reservation:', error);
            enqueueSnackbar('ไม่สามารถยืนยันการจองได้', { variant: 'error' });
        }
    };

    /**
     * Cancel reservation
     */
    const handleCancelReservation = async (id: string) => {
        try {
            // Call API to update reservation status
            await reservationService.update(id, {
                status: ReservationStatus.CANCELLED,
            });

            // Update store
            reservationsStore.updateReservation(id, {
                status: ReservationStatus.CANCELLED,
                cancelledAt: new Date(),
                cancelReason: 'ยกเลิกโดยผู้ใช้',
            });

            enqueueSnackbar('ยกเลิกการจองสำเร็จ', { variant: 'success' });
            // Refresh data to show updated status
            setRefreshTrigger(prev => prev + 1);

            // Update selected reservation status locally if open
            if (selectedReservation && selectedReservation.id === id) {
                setSelectedReservation({
                    ...selectedReservation,
                    status: ReservationStatus.CANCELLED
                });
            }
        } catch (error) {
            console.error('Failed to cancel reservation:', error);
            enqueueSnackbar('ไม่สามารถยกเลิกการจองได้', { variant: 'error' });
        }
    };

    /**
     * Mark as no-show
     */
    const handleMarkNoShow = async (id: string) => {
        try {
            // Call API to update reservation status
            await reservationService.update(id, {
                status: ReservationStatus.NO_SHOW,
            });

            // Update store
            reservationsStore.updateReservation(id, {
                status: ReservationStatus.NO_SHOW,
            });

            enqueueSnackbar('ทำเครื่องหมาย No-Show สำเร็จ', { variant: 'warning' });
            // Refresh data to show updated status
            setRefreshTrigger(prev => prev + 1);

            // Update selected reservation status locally if open
            if (selectedReservation && selectedReservation.id === id) {
                setSelectedReservation({
                    ...selectedReservation,
                    status: ReservationStatus.NO_SHOW
                });
            }
        } catch (error) {
            console.error('Failed to mark as no-show:', error);
            enqueueSnackbar('ไม่สามารถทำเครื่องหมาย No-Show ได้', { variant: 'error' });
        }
    };

    /**
     * Check-in from reservation
     */
    const handleCheckIn = async (id: string) => {
        try {
            // Call API to update reservation status
            await reservationService.update(id, {
                status: ReservationStatus.CHECKED_IN,
            });

            // Update store
            reservationsStore.updateReservation(id, {
                status: ReservationStatus.CHECKED_IN,
            });

            enqueueSnackbar('เช็คอินสำเร็จ', { variant: 'success' });
            setRefreshTrigger(prev => prev + 1);

            // Update selected reservation status locally if open
            if (selectedReservation && selectedReservation.id === id) {
                setSelectedReservation({
                    ...selectedReservation,
                    status: ReservationStatus.CHECKED_IN
                });
            }
        } catch (error) {
            console.error('Failed to check-in:', error);
            enqueueSnackbar('ไม่สามารถเช็คอินได้', { variant: 'error' });
        }
    };

    return (
        <>
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลการจอง..." />
            <ReservationsView
                refreshTrigger={refreshTrigger}
                onCreateReservation={handleCreateReservation}
                onEditReservation={handleEditReservation}
                onViewReservation={handleViewReservation}
                onMarkNoShow={handleMarkNoShow}
                onFetchData={handleFetchData}
                onFetchStats={handleFetchStats}
            />

            <ReservationFormDialog
                open={formDialogOpen}
                reservation={selectedReservation}
                preSelectedRoom={reservationsStore.preSelectedRoom}
                onClose={handleCloseForm}
                onSubmit={handleSubmitForm}
            />

            <ReservationDetailDialog
                open={detailDialogOpen}
                reservation={selectedReservation}
                onClose={handleCloseDetail}
                onEdit={(res) => {
                    // Convert Reservation back to DTO if needed, or just use the model
                    // But handleEditReservation expects DTO in the new signature?
                    // Wait, handleEditReservation expects DTO because it's called from View.
                    // But here it's called from Dialog which passes Reservation model.
                    // I need to adjust handleEditReservation to handle both or cast.
                    // Actually, I can just call setFormDialogOpen(true) directly here since I have the model.
                    setSelectedReservation(res);
                    setIsEditMode(true);
                    setDetailDialogOpen(false);
                    setFormDialogOpen(true);
                }}
                onConfirm={handleConfirmReservation}
                onCancel={handleCancelReservation}
                onMarkNoShow={handleMarkNoShow}
                onCheckIn={handleCheckIn}
            />
        </>
    );
});

export default ReservationsController;
