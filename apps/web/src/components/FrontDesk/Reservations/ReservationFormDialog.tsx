import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Grid2 as Grid,
    MenuItem,
    Typography,
    Box,
    Divider,
    InputAdornment,
    Alert,
    FormControl,
    InputLabel,
    Select,
    Autocomplete,
    Checkbox,
    FormControlLabel,
    Stack,
    useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { AddressAutocomplete } from '@/components/common/AddressAutocomplete';
import { AddressSearchResult } from '@/services/addressService';
import {
    Person as PersonIcon,
    Hotel as HotelIcon,
    Phone as PhoneIcon,
    Email as EmailIcon,
    CreditCard as CardIcon,
    DirectionsCar as CarIcon,
    CalendarToday as CalendarTodayIcon,
    // AccessTime as AccessTimeIcon,
} from '@mui/icons-material';
import { applyHotelCheckinTime, applyHotelCheckoutTime, getHotelCheckinTime, getHotelCheckoutTime } from '@/utils/hotelTimeHelper';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { observer } from 'mobx-react-lite';
import { hotelsStore, type Reservation } from '@/stores';
import { reservationService } from '@/features/FrontDesk/Services/reservationService';
import { BillingType, PaymentMethod } from '@hms/shared';

interface ReservationFormDialogProps {
    open: boolean;
    reservation?: Reservation | null;
    preSelectedRoom?: Reservation['room'] | null;
    onClose: () => void;
    onSubmit: (data: ReservationFormData) => Promise<void>;
}

export interface ReservationFormData {
    // Guest info
    guest: {
        id?: string;
        name: string;
        phone: string;
        email?: string;
        citizenId?: string;
        nationality?: string;
        companyName?: string;
        taxId?: string;
        address?: string;
        subDistrict?: string;
        district?: string;
        province?: string;
        zipCode?: string;
        isTaxInvoiceRequired?: boolean;
    };
    numberOfGuests: number;

    // Room info
    roomId: string;

    // Billing type
    billingType: BillingType;
    hours?: number;
    checkinTime?: Date;

    // Dates
    startTime?: Date;
    arrivalDate: Date;
    departureDate: Date;
    checkoutTime?: Date;

    // Additional info
    licensePlate?: string;
    specialRequests?: string;
    depositAmount?: number;
    roomPrice?: number;
    paymentMethod?: PaymentMethod;
}

const ReservationFormDialog: React.FC<ReservationFormDialogProps> = observer(({
    open,
    reservation,
    preSelectedRoom,
    onClose,
    onSubmit,
}) => {
    const theme = useTheme();
    const isNarrowScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const [showCompanyDetails, setShowCompanyDetails] = useState(false);
    // Helper function to normalize date to 00:00:00 (remove time)
    const normalizeDate = (date: Date): Date => {
        const newDate = new Date(date);
        newDate.setHours(0, 0, 0, 0);
        return newDate;
    };

    const [formData, setFormData] = useState<ReservationFormData>({
        guest: {
            name: '',
            phone: '',
            email: '',
            citizenId: '',
            nationality: 'Thai',
            isTaxInvoiceRequired: false,
        },
        numberOfGuests: 1,
        roomId: '',
        billingType: BillingType.DAILY, // default to daily
        hours: 3, // default hours for hourly booking
        arrivalDate: normalizeDate(new Date()),
        departureDate: normalizeDate(new Date(Date.now() + 86400000)), // Tomorrow
        licensePlate: '',
        specialRequests: '',
        depositAmount: 0,
        paymentMethod: PaymentMethod.CASH,
        roomPrice: 0,
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [apiAvailableRooms, setApiAvailableRooms] = useState<Reservation['room'][]>([]);
    const [depositAmountInput, setDepositAmountInput] = useState<string>('0');
    const [roomPriceInput, setRoomPriceInput] = useState<string>('0');

    /**
     * Fetch available rooms from API (with time-based checking)
     */
    const fetchAvailableRooms = async () => {
        if (!formData.arrivalDate || !formData.departureDate) {
            setApiAvailableRooms([]);
            return;
        }

        // For daily: check if departure is after arrival
        if (formData.billingType === 'daily' && formData.arrivalDate >= formData.departureDate) {
            setApiAvailableRooms([]);
            return;
        }

        // For hourly: need checkinTime and hours
        if (formData.billingType === 'hourly' && (!formData.checkinTime || !formData.hours)) {
            setApiAvailableRooms([]);
            return;
        }

        try {
            // Calculate checkinTime and checkoutTime
            let checkinTime: Date;
            let checkoutTime: Date;

            if (formData.billingType === 'daily') {
                checkinTime = new Date(formData.arrivalDate);
                applyHotelCheckinTime(checkinTime);

                checkoutTime = new Date(formData.departureDate);
                applyHotelCheckoutTime(checkoutTime);
            } else {
                // Hourly
                if (formData.checkinTime) {
                    checkinTime = new Date(formData.arrivalDate);
                    checkinTime.setHours(formData.checkinTime.getHours(), formData.checkinTime.getMinutes(), 0, 0);
                } else {
                    checkinTime = new Date(formData.arrivalDate);
                    applyHotelCheckinTime(checkinTime);
                }
                checkoutTime = new Date(checkinTime.getTime() + (formData.hours || 3) * 60 * 60 * 1000);
            }

            // For API: calculate correct departureDate from checkoutTime (may cross days)
            const apiDepartureDate = new Date(checkoutTime.getFullYear(), checkoutTime.getMonth(), checkoutTime.getDate());

            const response = await reservationService.getAvailableRooms(
                formData.arrivalDate,
                formData.billingType === 'hourly' || formData.billingType === 'temporary' ? apiDepartureDate : formData.departureDate,
                undefined, // hotelId
                reservation?.id, // excludeReservationId
                formData?.billingType,
                formData.hours,
                checkinTime,
                checkoutTime
            );

            // API returns RoomResponseDto[] which is compatible with Reservation['room'][]
            setApiAvailableRooms(response as Reservation['room'][]);
        } catch (error) {
            console.error('Failed to fetch available rooms:', error);
            setApiAvailableRooms([]);
        }
    };

    // Fetch available rooms when dialog opens or relevant fields change
    useEffect(() => {
        if (open && formData.arrivalDate && formData.departureDate) {
            fetchAvailableRooms();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, formData.arrivalDate, formData.departureDate, formData.billingType, formData.hours, formData.checkinTime]);

    const availableRooms = apiAvailableRooms;

    // Initialize form data when dialog opens
    useEffect(() => {
        if (!open) return;

        if (reservation) {

            // Extract time from checkinTime for hourly booking
            const checkinTime = reservation.checkinTime ? new Date(reservation.checkinTime) : new Date();

            setDepositAmountInput(reservation.depositAmount?.toString() || '0');
            setRoomPriceInput(reservation.roomPrice?.toString() || '0');

            setFormData({
                guest: {
                    id: reservation.guest?.id || '',
                    name: reservation.guest?.name || '',
                    phone: reservation.guest?.phone || '',
                    email: reservation.guest?.email || '',
                    citizenId: reservation.guest?.citizenId || '',
                    nationality: '',
                    companyName: reservation.guest?.companyName || '',
                    taxId: reservation.guest?.taxId || '',
                    address: reservation.guest?.address || '',
                    subDistrict: reservation.guest?.subDistrict || '',
                    district: reservation.guest?.district || '',
                    province: reservation.guest?.province || '',
                    zipCode: reservation.guest?.zipCode || '',
                    isTaxInvoiceRequired: reservation.guest?.isTaxInvoiceRequired || false
                },
                numberOfGuests: reservation.numberOfGuests || 1,
                roomId: reservation.room?.id || '',
                billingType: reservation.billingType || BillingType.DAILY,
                hours: reservation.hours || 3,
                checkinTime: checkinTime,
                arrivalDate: new Date(reservation.arrivalDate),
                departureDate: new Date(reservation.departureDate),
                licensePlate: reservation.licensePlate,
                specialRequests: reservation.specialRequests,
                depositAmount: reservation.depositAmount,
                paymentMethod: reservation.paymentMethod || PaymentMethod.CASH,
                roomPrice: reservation.roomPrice || 0,
                checkoutTime: reservation.checkoutTime ? new Date(reservation.checkoutTime) : undefined,
            });

            if (reservation.guest?.isTaxInvoiceRequired) {
                setShowCompanyDetails(true);
            }
        } else {
            // Create mode - DON'T pre-select room until we load available rooms
            // This prevents selecting an unavailable room by default
            const defaultArrival = normalizeDate(new Date());
            const defaultDeparture = normalizeDate(new Date(Date.now() + 86400000));

            const defaultStartTime = new Date();
            applyHotelCheckinTime(defaultStartTime); // Default hotel's check-in time

            setDepositAmountInput('0');
            setRoomPriceInput('0');

            setFormData({
                guest: {
                    name: '',
                    phone: '',
                    email: '',
                    citizenId: '',
                    nationality: 'Thai',
                    isTaxInvoiceRequired: false,
                },
                numberOfGuests: 1,
                roomId: '', // CRITICAL: Empty - user MUST select after available rooms load
                billingType: BillingType.DAILY,
                hours: 3,
                checkinTime: defaultStartTime,
                arrivalDate: defaultArrival,
                departureDate: defaultDeparture,
                licensePlate: '',
                specialRequests: '',
                depositAmount: 0,
                paymentMethod: PaymentMethod.CASH,
                roomPrice: 0,
            });
        }
        setErrors({});
    }, [reservation, preSelectedRoom, open]);

    // Auto-select preSelectedRoom if available when dialog opens
    useEffect(() => {
        if (!open || !preSelectedRoom || formData.roomId || reservation) return;

        const isAvailable = availableRooms.some(r => r?.id === preSelectedRoom.id);
        if (isAvailable) {
            setFormData(prev => ({ ...prev, roomId: preSelectedRoom.id }));
        }
    }, [open, preSelectedRoom, availableRooms, formData.roomId, reservation]);

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};



        // Guest validation
        if (!formData.guest.phone.trim()) {
            newErrors.guestPhone = 'กรุณาระบุเบอร์โทรศัพท์';
        } else if (!/^\d{9,10}$/.test(formData.guest.phone.replace(/-/g, ''))) {
            newErrors.guestPhone = 'เบอร์โทรศัพท์ไม่ถูกต้อง';
        }

        if (formData.guest.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.guest.email)) {
            newErrors.guestEmail = 'อีเมลไม่ถูกต้อง';
        }

        // Room validation
        if (!formData.roomId) {
            newErrors.roomId = 'กรุณาเลือกห้อง';
        } else if (!availableRooms.find(r => r?.id === formData.roomId)) {
            newErrors.roomId = 'ห้องนี้ไม่ว่างในช่วงวันที่ที่เลือก กรุณาเลือกห้องอื่นหรือเปลี่ยนวันที่';
        }

        // Date validation
        if (!formData.arrivalDate) {
            newErrors.arrivalDate = formData.billingType === 'daily'
                ? 'กรุณาเลือกวันเข้าพัก'
                : 'กรุณาเลือกวันที่เริ่มต้น';
        }

        // Validate departure date only for daily billing
        if (formData.billingType === 'daily') {
            if (!formData.departureDate) {
                newErrors.departureDate = 'กรุณาเลือกวันออก';
            }

            if (formData.arrivalDate && formData.departureDate) {
                if (formData.departureDate <= formData.arrivalDate) {
                    newErrors.departureDate = 'วันออกต้องหลังจากวันเข้าพัก';
                }
            }
        }

        // Billing type and hours validation
        if (formData.billingType === 'hourly') {
            if (!formData.hours || formData.hours < 1) {
                newErrors.hours = 'กรุณาระบุจำนวนชั่วโมง';
            } else if (formData.hours > 24) {
                newErrors.hours = 'จำนวนชั่วโมงไม่ควรเกิน 24 ชั่วโมง';
            }
        }

        // Number of guests validation
        if (formData.numberOfGuests < 1) {
            newErrors.numberOfGuests = 'จำนวนผู้เข้าพักต้องมากกว่า 0';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;

        setLoading(true);
        try {
            await onSubmit(formData);
            onClose();
        } catch (error) {
            console.error('Failed to submit reservation:', error);
        } finally {
            setLoading(false);
        }
    };


    const handleChange = (field: string, value: string | number | Date) => {
        // Normalize dates to remove time (set to 00:00:00)
        if (field === 'arrivalDate' && value instanceof Date) {
            value = normalizeDate(value);
        } else if (field === 'departureDate' && value instanceof Date) {
            value = normalizeDate(value);
        }

        setFormData((prev) => {
            const newData = {
                ...prev,
                [field]: value,
            };

            // Auto-calculate departureDate for hourly billing
            if (field === 'billingType') {
                // Reset room selection when billing type changes (different availability)
                newData.roomId = '';
                newData.roomPrice = 0;

                if (value === 'hourly') {
                    // For hourly: set departure to same day (will be calculated by backend)
                    newData.departureDate = newData.arrivalDate;
                    newData.hours = 3;

                    // Calculate checkout time = arrival + 3 hours
                    const checkoutTime = new Date(newData.arrivalDate);
                    if (newData.checkinTime) {
                        checkoutTime.setHours(newData.checkinTime.getHours() + 3, newData.checkinTime.getMinutes(), 0, 0);
                    } else {
                        const defaultStartTime = new Date();
                        applyHotelCheckinTime(defaultStartTime);
                        checkoutTime.setHours(defaultStartTime.getHours() + 3, defaultStartTime.getMinutes(), 0, 0);
                    }

                    // If checkout crosses to next day, update departure date
                    if (checkoutTime.getDate() !== newData.arrivalDate.getDate()) {
                        newData.departureDate = normalizeDate(checkoutTime);
                    }
                } else if (value === 'temporary') {


                    // For hourly: set departure to same day (will be calculated by backend)
                    newData.departureDate = newData.arrivalDate;
                    newData.hours = hotelsStore?.hotel?.temporaryStay ?? 3;

                    // Calculate checkout time = arrival + 3 hours
                    const checkoutTime = new Date(newData.arrivalDate);
                    if (newData.checkinTime) {
                        checkoutTime.setHours(newData.checkinTime.getHours() + newData.hours, newData.checkinTime.getMinutes(), 0, 0);
                        newData.departureDate = checkoutTime;
                        newData.checkoutTime = checkoutTime;
                    } else {
                        const defaultStartTime = new Date();
                        applyHotelCheckinTime(defaultStartTime);
                        checkoutTime.setHours(defaultStartTime.getHours() + newData.hours, defaultStartTime.getMinutes(), 0, 0);
                        newData.departureDate = checkoutTime;
                        newData.checkoutTime = checkoutTime;
                    }

                    // If checkout crosses to next day, update departure date
                    if (checkoutTime.getDate() !== newData.arrivalDate.getDate()) {
                        newData.departureDate = normalizeDate(checkoutTime);
                        newData.checkoutTime = checkoutTime;
                    }
                } else {
                    // For daily: set departure to next day
                    const nextDay = new Date(newData.arrivalDate);
                    nextDay.setDate(nextDay.getDate() + 1);
                    newData.departureDate = normalizeDate(nextDay);
                }
            }

            // If changing hours in hourly mode, auto-calculate departureDate
            if (field === 'hours' && newData.billingType === 'hourly') {
                newData.departureDate = newData.arrivalDate;
            }

            // If changing arrival date in hourly mode, update departure
            if (field === 'arrivalDate' && newData.billingType === 'hourly') {
                newData.departureDate = value as Date;
            }

            // If changing arrival date in daily mode, set departure to next day
            if (field === 'arrivalDate' && newData.billingType === 'daily') {
                const nextDay = new Date(value as Date);
                nextDay.setDate(nextDay.getDate() + 1);
                newData.departureDate = normalizeDate(nextDay);
            }



            if (field === 'checkinTime' && newData.billingType === 'temporary') {
                // Calculate checkout time = arrival + hours
                newData.departureDate = newData.arrivalDate;
                newData.hours = hotelsStore?.hotel?.temporaryStay ?? 3;
                // Calculate checkout time = arrival + 3 hours
                const checkoutTime = new Date(newData.arrivalDate);
                if (newData.checkinTime) {
                    checkoutTime.setHours(newData.checkinTime.getHours() + newData.hours, newData.checkinTime.getMinutes(), 0, 0);
                    newData.departureDate = checkoutTime;
                    newData.checkoutTime = checkoutTime;
                } else {
                    const defaultStartTime = new Date();
                    applyHotelCheckinTime(defaultStartTime);
                    checkoutTime.setHours(defaultStartTime.getHours() + newData.hours, defaultStartTime.getMinutes(), 0, 0);
                    newData.departureDate = checkoutTime;
                    newData.checkoutTime = checkoutTime;
                }

                // If checkout crosses to next day, update departure date
                if (checkoutTime.getDate() !== newData.arrivalDate.getDate()) {
                    newData.departureDate = normalizeDate(checkoutTime);
                    newData.checkoutTime = normalizeDate(checkoutTime);
                }
            }

            return newData;
        });
    };

    const handleGuestChange = (field: string, value: string | boolean) => {
        setFormData((prev) => ({
            ...prev,
            guest: {
                ...prev.guest,
                [field]: value,
            },
        }));
    };

    // Helper function to get effective price (promotion price if available, otherwise regular price)
    const getEffectivePrice = (room: Reservation['room'] | undefined, billingType: BillingType): number => {
        if (!room) return 0;
        if (billingType === BillingType.DAILY) {
            const promotionPrice = room?.roomType?.promotionBasePrice || 0;
            if (promotionPrice > 0) return promotionPrice;
            return room?.roomType?.basePrice || 0;
        } else {
            const promotionPrice = room?.roomType?.promotionTemporaryPrice || 0;
            if (promotionPrice > 0) return promotionPrice;
            return room?.roomType?.temporaryPrice || 0;
        }
    };

    // Helper function to check if promotion price is active
    const isPromotionActive = (room: Reservation['room'] | undefined, billingType: BillingType): boolean => {
        if (!room) return false;
        if (billingType === BillingType.DAILY) {
            return (room?.roomType?.promotionBasePrice || 0) > 0;
        } else {
            return (room?.roomType?.promotionTemporaryPrice || 0) > 0;
        }
    };

    // Calculate pricing
    const selectedRoom = availableRooms.find((r) => r?.id === formData.roomId);
    const nights = formData.arrivalDate && formData.departureDate
        ? Math.ceil((formData.departureDate.getTime() - formData.arrivalDate.getTime()) / (1000 * 60 * 60 * 24))
        : 0;

    // Master Rate (Per Night or Per Stay)
    const masterRate = selectedRoom ? getEffectivePrice(selectedRoom, formData.billingType) : 0;

    // Calculate extra guest charges
    const guestPerRoom = selectedRoom?.roomType?.guestPerRoom || 1;
    const pricePerExtraGuest = selectedRoom?.roomType?.pricePerExtraGuest || 0;
    const actualGuests = formData.numberOfGuests || 1;

    let extraGuests = 0;
    let extraGuestCharge = 0;

    if (actualGuests > guestPerRoom && pricePerExtraGuest > 0) {
        extraGuests = actualGuests - guestPerRoom;
        extraGuestCharge = extraGuests * pricePerExtraGuest;

        // For daily billing, multiply by nights
        if (formData.billingType === 'daily') {
            extraGuestCharge = extraGuestCharge * nights;
        }
    }

    // Total Expected Room Cost
    const totalRoomCost = formData.billingType === 'daily'
        ? masterRate * nights
        : masterRate;

    // Total with extra guest charges
    const totalWithExtras = totalRoomCost + extraGuestCharge;

    // Received Amount (from Input)
    const receivedAmount = formData.roomPrice || 0;

    // Outstanding
    const outstandingAmount = totalWithExtras - receivedAmount;

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns}>
            <Dialog
                open={open}
                onClose={onClose}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: { xs: 2, sm: 3 },
                        maxHeight: { xs: 'calc(100dvh - 24px)', sm: '90vh' },
                        m: { xs: 1.5, sm: 'auto' },
                        width: { xs: 'calc(100% - 24px)', sm: 'auto' },
                    },
                }}
            >
                <DialogTitle
                    sx={{
                        pb: 1,
                        px: { xs: 2, sm: 3 },
                        pt: { xs: 2, sm: 2 },
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                        <Box
                            sx={{
                                width: { xs: 36, sm: 40 },
                                height: { xs: 36, sm: 40 },
                                borderRadius: 1.5,
                                bgcolor: (t) => t.palette.mode === 'dark' ? 'rgba(109, 156, 112, 0.18)' : 'rgba(109, 156, 112, 0.10)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                            }}
                        >
                            <HotelIcon color="primary" fontSize="small" />
                        </Box>
                        <Typography
                            variant="h6"
                            fontWeight={700}
                            sx={{ fontSize: { xs: '1.05rem', sm: '1.25rem' }, minWidth: 0 }}
                            noWrap
                        >
                            {reservation ? 'แก้ไขการจอง' : 'สร้างการจองใหม่'}
                        </Typography>
                    </Box>
                </DialogTitle>

                <DialogContent
                    dividers={!isNarrowScreen}
                    sx={{
                        px: { xs: 2, sm: 3 },
                        py: { xs: 1, sm: 2 },
                    }}
                >
                    <Grid container spacing={{ xs: 1.25, sm: 1.5 }}>
                        {/* Date Selection Section */}
                        <Grid size={12}>
                            <Box
                                sx={{
                                    display: 'flex',
                                    flexDirection: { xs: 'column', sm: 'row' },
                                    alignItems: { xs: 'stretch', sm: 'center' },
                                    justifyContent: 'space-between',
                                    gap: { xs: 1, sm: 1.5 },
                                    mb: 1,
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                                    <CalendarTodayIcon color="primary" />
                                    <Typography
                                        variant="subtitle1"
                                        fontWeight={600}
                                        sx={{ lineHeight: 1.2, wordBreak: 'break-word' }}
                                    >
                                        {formData.billingType === 'daily'
                                            ? 'เลือกวันที่เช็คอิน - เช็คเอาท์'
                                            : 'เลือกวันที่และเวลาเริ่มต้น'}
                                    </Typography>
                                </Box>
                                <Box
                                    sx={{
                                        display: 'inline-flex',
                                        gap: 0.5,
                                        p: 0.5,
                                        bgcolor: 'action.hover',
                                        borderRadius: 1.5,
                                        border: 1,
                                        borderColor: 'divider',
                                        alignSelf: { xs: 'flex-end', sm: 'auto' },
                                        flexShrink: 0,
                                    }}
                                >
                                    <Box
                                        onClick={() => handleChange('billingType', 'daily')}
                                        sx={{
                                            px: 2,
                                            py: 0.5,
                                            cursor: 'pointer',
                                            borderRadius: 1,
                                            bgcolor: formData.billingType === 'daily' ? 'primary.main' : 'transparent',
                                            color: formData.billingType === 'daily' ? 'white' : 'text.secondary',
                                            transition: 'all 0.15s',
                                            '&:hover': {
                                                color: formData.billingType === 'daily' ? 'white' : 'text.primary',
                                            }
                                        }}
                                    >
                                        <Typography variant="caption" fontWeight={500}>
                                            ค้างคืน
                                        </Typography>
                                    </Box>
                                    <Box
                                        onClick={() => handleChange('billingType', 'temporary')}
                                        sx={{
                                            px: 2,
                                            py: 0.5,
                                            cursor: 'pointer',
                                            borderRadius: 1,
                                            bgcolor: (formData.billingType === 'hourly' || formData.billingType === 'temporary') ? 'primary.main' : 'transparent',
                                            color: (formData.billingType === 'hourly' || formData.billingType === 'temporary') ? 'white' : 'text.secondary',
                                            transition: 'all 0.15s',
                                            '&:hover': {
                                                color: (formData.billingType === 'hourly' || formData.billingType === 'temporary') ? 'white' : 'text.primary',
                                            }
                                        }}
                                    >
                                        <Typography variant="caption" fontWeight={500}>
                                            ชั่วคราว
                                        </Typography>
                                    </Box>
                                </Box>
                            </Box>
                        </Grid>

                        <Grid size={{ xs: 12, sm: (formData.billingType === 'hourly' || formData.billingType === 'temporary') ? 6 : 6 }}>
                            <DatePicker
                                label={formData.billingType === 'daily' ? 'วันเช็คอิน' : 'วันที่เริ่มต้น'}
                                value={formData.arrivalDate}
                                onChange={(newValue) => handleChange('arrivalDate', newValue || new Date())}
                                format="dd/MM/yyyy"
                                slotProps={{
                                    textField: {
                                        fullWidth: true,
                                        required: true,
                                        error: !!errors.arrivalDate,
                                        helperText: errors.arrivalDate || (formData.billingType === 'daily' ? `เช็คอิน ${getHotelCheckinTime().substring(0, 5)} น.` : undefined),
                                    },
                                }}
                            />
                        </Grid>

                        {/* Show time picker for hourly billing */}
                        {(formData.billingType === 'hourly' || formData.billingType === 'temporary') && (
                            <Grid size={{ xs: 12, sm: 3 }}>
                                <TimePicker
                                    label="เวลาเริ่มต้น"
                                    value={formData.checkinTime}
                                    onChange={(newValue) => handleChange('checkinTime', newValue || new Date())}
                                    ampm={false}
                                    format="HH:mm"
                                    slotProps={{
                                        textField: {
                                            fullWidth: true,
                                            required: true,
                                            helperText: 'เลือกเวลาที่จะเริ่มเข้าพัก',
                                        },
                                    }}
                                />
                            </Grid>
                        )}

                        {/* Show time picker for hourly billing */}
                        {(formData.billingType === 'hourly' || formData.billingType === 'temporary') && (
                            <Grid size={{ xs: 12, sm: 3 }}>
                                <TimePicker
                                    disabled
                                    label="เวลาสิ้นสุด"
                                    value={formData?.checkoutTime}
                                    ampm={false}
                                    format="HH:mm"
                                    slotProps={{
                                        textField: {
                                            fullWidth: true,

                                        },
                                    }}
                                />
                            </Grid>
                        )}

                        {/* Show departure date only for daily billing */}
                        {formData.billingType === 'daily' && (
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <DatePicker
                                    label="วันเช็คเอาท์"
                                    value={formData.departureDate}
                                    onChange={(newValue) => handleChange('departureDate', newValue || new Date())}
                                    minDate={formData.arrivalDate}
                                    format="dd/MM/yyyy"
                                    slotProps={{
                                        textField: {
                                            fullWidth: true,
                                            required: true,
                                            error: !!errors.departureDate,
                                            helperText: errors.departureDate || `เช็คเอาท์ ${getHotelCheckoutTime().substring(0, 5)} น.`,
                                        },
                                    }}
                                />
                            </Grid>
                        )}

                        {/* Show alert when no rooms available (only if form is valid) */}
                        {availableRooms.length === 0 && (
                            (formData.billingType === 'daily' && formData.arrivalDate < formData.departureDate) ||
                            ((formData.billingType === 'hourly' || formData.billingType === 'temporary') && formData.checkinTime && formData.hours)
                        ) && (
                                <Grid size={12}>
                                    <Alert severity="warning" sx={{ mb: 2 }}>
                                        <Typography variant="body2" fontWeight={500} gutterBottom>
                                            ไม่มีห้องว่างในช่วงวันที่ที่เลือก
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            กรุณาเลือกวันที่อื่น หรือติดต่อเจ้าหน้าที่เพื่อตรวจสอบห้องว่าง
                                        </Typography>
                                    </Alert>
                                </Grid>
                            )}

                        {/* Guest Information Section */}
                        <Grid size={12}>
                            <Divider sx={{ my: 1 }} />
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                <PersonIcon color="primary" />
                                <Typography variant="subtitle1" fontWeight={600}>
                                    ข้อมูลผู้เข้าพัก
                                </Typography>
                            </Box>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 8 }}>
                            <TextField
                                fullWidth
                                label="ชื่อ-นามสกุล"
                                value={formData.guest.name}
                                onChange={(e) => handleGuestChange('name', e.target.value)}
                                error={!!errors.guestName}
                                helperText={errors.guestName}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <PersonIcon />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 4 }}>
                            <TextField
                                fullWidth
                                label="เบอร์โทรศัพท์"
                                required
                                value={formData.guest.phone}
                                onChange={(e) => handleGuestChange('phone', e.target.value)}
                                error={!!errors.guestPhone}
                                helperText={errors.guestPhone}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <PhoneIcon />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 5 }}>
                            <TextField
                                fullWidth
                                label="อีเมล"
                                type="email"
                                value={formData.guest.email}
                                onChange={(e) => handleGuestChange('email', e.target.value)}
                                error={!!errors.guestEmail}
                                helperText={errors.guestEmail}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <EmailIcon />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 5 }}>
                            <TextField
                                fullWidth
                                label="เลขบัตรประชาชน"
                                value={formData.guest.citizenId}
                                onChange={(e) => handleGuestChange('citizenId', e.target.value)}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <CardIcon />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 2 }}>
                            <TextField
                                fullWidth
                                type="number"
                                label="จำนวนผู้เข้าพัก"
                                required
                                value={formData.numberOfGuests}
                                onChange={(e) => handleChange('numberOfGuests', parseInt(e.target.value) || 1)}
                                error={!!errors.numberOfGuests}
                                helperText={errors.numberOfGuests}
                                slotProps={{
                                    htmlInput: {
                                        min: 1,
                                    },
                                }}
                            />
                        </Grid>

                        <Grid size={12}>
                            <FormControlLabel
                                control={<Checkbox checked={showCompanyDetails} onChange={(e) => {
                                    setShowCompanyDetails(e.target.checked);
                                    handleGuestChange('isTaxInvoiceRequired', e.target.checked);
                                }} />}
                                label="ออกใบกำกับภาษี / ข้อมูลบริษัท"
                            />
                        </Grid>

                        {showCompanyDetails && (
                            <>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        label="ชื่อบริษัท"
                                        value={formData.guest.companyName || ''}
                                        onChange={(e) => handleGuestChange('companyName', e.target.value)}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        label="เลขประจำตัวผู้เสียภาษี"
                                        value={formData.guest.taxId || ''}
                                        onChange={(e) => handleGuestChange('taxId', e.target.value)}
                                    />
                                </Grid>
                                <Grid size={12}>
                                    <AddressAutocomplete
                                        address={formData.guest.address || ''}
                                        subDistrict={formData.guest.subDistrict || ''}
                                        district={formData.guest.district || ''}
                                        province={formData.guest.province || ''}
                                        zipCode={formData.guest.zipCode || ''}
                                        onChange={(address: AddressSearchResult) => {
                                            handleGuestChange('address', address.address || '');
                                            handleGuestChange('subDistrict', address.subDistrict);
                                            handleGuestChange('district', address.district);
                                            handleGuestChange('province', address.province);
                                            handleGuestChange('zipCode', address.zipCode.toString());
                                        }}
                                    />
                                </Grid>
                            </>
                        )}

                        {/* Room Selection Section */}
                        <Grid size={12}>
                            <Divider sx={{ my: 1 }} />
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                <HotelIcon color="primary" />
                                <Typography variant="subtitle1" fontWeight={600}>
                                    เลือกห้องพัก
                                </Typography>
                            </Box>
                        </Grid>

                        <Grid size={12}>
                            <Autocomplete
                                fullWidth
                                disabled={availableRooms.length === 0}
                                options={availableRooms}
                                value={availableRooms.find(room => room?.id === formData.roomId) || null}
                                onChange={(_, newValue) => handleChange('roomId', newValue?.id || '')}
                                getOptionLabel={(option) => {
                                    const price = getEffectivePrice(option, formData.billingType);
                                    const priceLabel = formData.billingType === 'daily'
                                        ? `฿${price.toLocaleString()}/คืน`
                                        : `฿${price.toLocaleString()}`;
                                    return `${option?.number || 'N/A'} - ${option?.roomType?.name || 'Unknown'} (${priceLabel})`;
                                }}
                                renderOption={(props, option) => {
                                    // Extract key from props to avoid React warning
                                    const { key, ...otherProps } = props;

                                    const price = getEffectivePrice(option, formData.billingType);
                                    const hasPromotion = isPromotionActive(option, formData.billingType);
                                    const priceLabel = formData.billingType === 'daily'
                                        ? `฿${price.toLocaleString()}/คืน`
                                        : `฿${price.toLocaleString()}`;

                                    return (
                                        <li key={key} {...otherProps}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                                <Typography variant="body2" sx={{ flexGrow: 1 }}>
                                                    {option?.number || 'N/A'} - {option?.roomType?.name || 'Unknown'} ({priceLabel})
                                                </Typography>
                                                {hasPromotion && (
                                                    <Box sx={{ ml: 1, px: 1, py: 0.25, bgcolor: 'error.main', color: 'white', borderRadius: 0.5, fontSize: '0.7rem', fontWeight: 'bold' }}>
                                                        PROMOTION
                                                    </Box>
                                                )}
                                            </Box>
                                        </li>
                                    );
                                }}
                                renderInput={(params) => (
                                    <TextField
                                        {...params}
                                        label="เลือกห้อง"
                                        required
                                        error={!!errors.roomId}
                                        helperText={errors.roomId || (availableRooms.length > 0 ? `มีห้องว่าง ${availableRooms.length} ห้อง สำหรับวันที่เลือก` : 'ไม่มีห้องว่าง - กรุณาเลือกวันที่อื่น')}
                                        placeholder={availableRooms.length === 0 ? "ไม่มีห้องว่าง" : "ค้นหาห้อง..."}
                                    />
                                )}
                                noOptionsText="ไม่พบห้องที่ค้นหา"
                                loadingText="กำลังโหลด..."
                            />
                        </Grid>

                        {/* Additional Information */}

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                type="text"
                                label="ราคาห้องที่ได้รับ (บาท)"
                                value={roomPriceInput}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                        setRoomPriceInput(value);
                                        handleChange('roomPrice', value === '' ? 0 : Number(value));
                                    }
                                }}
                                placeholder="0"
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                type="text"
                                label="มัดจำ (บาท)"
                                value={depositAmountInput}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                        setDepositAmountInput(value);
                                        handleChange('depositAmount', value === '' ? 0 : Number(value));
                                    }
                                }}
                                placeholder="0"
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <FormControl fullWidth>
                                <InputLabel>วิธีการชำระ</InputLabel>
                                <Select
                                    value={formData.paymentMethod || 'cash'}
                                    onChange={(e) => handleChange('paymentMethod', e.target.value as 'cash' | 'card' | 'transfer')}
                                    label="วิธีการชำระ"
                                >
                                    <MenuItem value="cash">เงินสด</MenuItem>
                                    <MenuItem value="card">บัตรเครดิต/เดบิต</MenuItem>
                                    <MenuItem value="transfer">โอนเงิน</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                label="ทะเบียนรถ (ถ้ามี)"
                                value={formData.licensePlate}
                                onChange={(e) => handleChange('licensePlate', e.target.value)}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <CarIcon />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            />
                        </Grid>

                        <Grid size={12}>
                            <TextField
                                fullWidth
                                multiline
                                rows={3}
                                label="คำขอพิเศษ / หมายเหตุ"
                                value={formData.specialRequests}
                                onChange={(e) => handleChange('specialRequests', e.target.value)}
                                placeholder="ระบุคำขอพิเศษหรือข้อมูลเพิ่มเติม..."
                            />
                        </Grid>

                        {/* Price Calculation */}
                        {selectedRoom && (formData.billingType === 'daily' ? nights > 0 : true) && (
                            <>
                                <Grid size={12}
                                    sx={{
                                        width: '100%',
                                        borderRadius: 1,
                                        display: 'flex',
                                        flexDirection: 'column',
                                    }}
                                >
                                    <Divider sx={{ my: 1 }} />
                                    <Grid container spacing={1} sx={{ p: 1 }}>
                                        {/* ราคาห้องพัก (Master Rate) */}
                                        <Grid size={4}>
                                        </Grid>
                                        <Grid size={4}>
                                            <Typography variant="body1" textAlign='end' fontWeight={'bold'}>
                                                {formData.billingType === 'daily' ? 'ราคาห้องพัก (ต่อคืน):' : 'ราคาห้องพัก (ชั่วคราว):'}
                                            </Typography>
                                        </Grid>
                                        <Grid size={4}>
                                            <Typography variant="body1" textAlign='end'>
                                                {masterRate.toLocaleString()} <b>บาท</b>
                                            </Typography>
                                        </Grid>

                                        {/* จำนวนคืน (Only for Daily) */}
                                        {formData.billingType === 'daily' && (
                                            <>
                                                <Grid size={4}></Grid>
                                                <Grid size={4}>
                                                    <Typography variant="body1" textAlign='end' fontWeight={'bold'}>
                                                        จำนวนคืน:
                                                    </Typography>
                                                </Grid>
                                                <Grid size={4}>
                                                    <Typography variant="body1" textAlign='end'>
                                                        {nights} <b>คืน</b>
                                                    </Typography>
                                                </Grid>
                                            </>
                                        )}

                                        {/* ยอดรวมค่าห้อง (Total Room Cost) */}
                                        <Grid size={4}></Grid>
                                        <Grid size={4}>
                                            <Typography variant="body1" textAlign='end' fontWeight={'bold'}>
                                                ยอดรวมค่าห้อง:
                                            </Typography>
                                        </Grid>
                                        <Grid size={4}>
                                            <Typography variant="body1" textAlign='end'>
                                                {totalRoomCost.toLocaleString()} <b>บาท</b>
                                            </Typography>
                                        </Grid>

                                        {/* ค่าผู้เข้าพักเกิน (Extra Guest Charge) */}
                                        {extraGuestCharge > 0 && (
                                            <>
                                                <Grid size={4}></Grid>
                                                <Grid size={4}>
                                                    <Typography variant="body1" textAlign='end' fontWeight={'bold'} color="warning.main">
                                                        ค่าผู้เข้าพักเกิน ({extraGuests} คน):
                                                    </Typography>
                                                </Grid>
                                                <Grid size={4}>
                                                    <Typography variant="body1" textAlign='end' color="warning.main">
                                                        {extraGuestCharge.toLocaleString()} <b>บาท</b>
                                                    </Typography>
                                                </Grid>
                                            </>
                                        )}

                                        {/* ยอดรวมทั้งหมด (Total with Extras) */}
                                        {extraGuestCharge > 0 && (
                                            <>
                                                <Grid size={4}></Grid>
                                                <Grid size={4}>
                                                    <Typography variant="body1" textAlign='end' fontWeight={'bold'}>
                                                        ยอดรวมทั้งหมด:
                                                    </Typography>
                                                </Grid>
                                                <Grid size={4}>
                                                    <Typography variant="body1" textAlign='end' fontWeight={'bold'}>
                                                        {totalWithExtras.toLocaleString()} <b>บาท</b>
                                                    </Typography>
                                                </Grid>
                                            </>
                                        )}

                                        {/* ชำระแล้ว (Received Room Price) */}
                                        <Grid size={4}></Grid>
                                        <Grid size={4}>
                                            <Typography variant="body1" textAlign='end' fontWeight={'bold'}>
                                                ชำระค่าห้องแล้ว:
                                            </Typography>
                                        </Grid>
                                        <Grid size={4}>
                                            <Typography variant="body1" textAlign='end' color="success.main">
                                                {receivedAmount.toLocaleString()} <b>บาท</b>
                                            </Typography>
                                        </Grid>

                                        {/* มัดจำ */}
                                        <Grid size={4}></Grid>
                                        <Grid size={4}>
                                            <Typography variant="body1" textAlign='end' fontWeight={'bold'}>
                                                มัดจำ:
                                            </Typography>
                                        </Grid>
                                        <Grid size={4}>
                                            <Typography variant="body1" textAlign='end'>
                                                {Number(formData.depositAmount).toLocaleString()} <b>บาท</b>
                                            </Typography>
                                        </Grid>

                                        {/* ค้างชำระ (Outstanding) */}
                                        <Grid size={4}></Grid>
                                        <Grid size={4}>
                                            <Typography variant="h6" fontWeight={700} color={outstandingAmount > 0 ? "error.main" : "primary.main"} textAlign='end'>
                                                ค้างชำระ:
                                            </Typography>
                                        </Grid>
                                        <Grid size={4}>
                                            <Typography variant="h6" fontWeight={700} color={outstandingAmount > 0 ? "error.main" : "primary.main"} textAlign='end'>
                                                {outstandingAmount.toLocaleString()} บาท
                                            </Typography>
                                        </Grid>
                                    </Grid>
                                </Grid>
                            </>
                        )}
                    </Grid>
                </DialogContent>

                <DialogActions
                    sx={
                        isNarrowScreen
                            ? {
                                  px: 2,
                                  pb: 'max(16px, env(safe-area-inset-bottom))',
                                  pt: 1,
                              }
                            : {
                                  px: 3,
                                  py: 2,
                              }
                    }
                >
                    {isNarrowScreen ? (
                        <Stack spacing={1} sx={{ width: '100%' }}>
                            <Button
                                onClick={handleSubmit}
                                variant="contained"
                                disabled={loading || availableRooms.length === 0 || !formData.roomId}
                                fullWidth
                                sx={{ minHeight: 44 }}
                            >
                                {loading ? 'กำลังบันทึก...' : reservation ? 'บันทึกการแก้ไข' : 'สร้างการจอง'}
                            </Button>
                            <Button onClick={onClose} disabled={loading} variant="outlined" fullWidth sx={{ minHeight: 44 }}>
                                ยกเลิก
                            </Button>
                        </Stack>
                    ) : (
                        <>
                            <Button onClick={onClose} disabled={loading}>
                                ยกเลิก
                            </Button>
                            <Button
                                onClick={handleSubmit}
                                variant="contained"
                                disabled={loading || availableRooms.length === 0 || !formData.roomId}
                                sx={{ minWidth: 120 }}
                            >
                                {loading ? 'กำลังบันทึก...' : reservation ? 'บันทึกการแก้ไข' : 'สร้างการจอง'}
                            </Button>
                        </>
                    )}
                </DialogActions>
            </Dialog>
        </LocalizationProvider>
    );
});

export default ReservationFormDialog;
