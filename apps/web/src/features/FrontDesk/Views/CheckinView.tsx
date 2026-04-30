import { observer } from 'mobx-react-lite';
import {
    Alert,
    Autocomplete,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Divider,
    FormControl,
    Grid2 as Grid,
    IconButton,
    InputAdornment,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    TextField,
    Tooltip,
    Typography,
    FormControlLabel,
    Checkbox,
    Tabs,
    Tab,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
    Login as LoginIcon,
    Refresh as RefreshIcon,
    PhotoCamera as CameraIcon,
    CalendarMonth as CalendarIcon,
    PersonAdd as WalkInIcon,
    Image as ImageIcon,
    Check as CheckIcon,
    Clear as ClearIcon,
    DirectionsCar as CarIcon,
    Videocam as VideocamIcon,
    VideocamOff as VideocamOffIcon,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { useCallback, useEffect, useRef, useState } from 'react';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import EditIcon from '@mui/icons-material/Edit';
import CancelIcon from '@mui/icons-material/Cancel';

import { AddressAutocomplete } from '@/components/common/AddressAutocomplete';
import { AddressSearchResult } from '@/services/addressService';
import { CreateCheckinDto, BillingType } from '@hms/shared';
import { cameraService } from '../Services/cameraService';
import { pageSubtitleSx } from '@/constants/pageTypography';

interface CheckinViewProps {
    availableRooms: Array<{
        id: string;
        roomNumber: string;
        floor: number;
        status: string;
        cleanStatus?: string;
        roomType?: { name: string; };
    }>;
    todayReservations: Array<{
        id: string;
        bookingNumber: string;
        guest: { name: string; phone: string; };
        room: { roomNumber: string; id: string; };
        arrivalDate: Date;
        billingType: BillingType;
        checkinTime: Date;
        checkoutTime: Date;
    }>;
    upcomingReservations: Array<{
        id: string;
        bookingNumber: string;
        guest: { name: string; phone: string; };
        room: { roomNumber: string; id: string; };
        arrivalDate: Date;
        billingType: BillingType;
        checkinTime: Date;
        checkoutTime: Date;
    }>;
    formData: Partial<CreateCheckinDto> & { numberOfGuests: number; };
    selectedReservation: unknown;
    checkinMode: 'walk-in' | 'reservation';
    lprCapturing: boolean;
    lprResult: string | null;
    lprError: string | null;
    onDismissLprError: () => void;
    onLprImageSelected: (file: File) => void;
    lprIpCameraEnabled: boolean | null;
    isValid: boolean;
    isSubmitting: boolean;
    onFormChange: (field: string, value: string | number | Date | boolean) => void;
    onCheckinModeChange: (mode: 'walk-in' | 'reservation') => void;
    onReservationSelect: (reservationId: string) => void;
    onSubmit: () => void;
    onReset: () => void;
    error: { field: string; message: string; };
    calculateTotalAmount: () => {
        amount: number;
        unit: string;
        quantity: number;
        canCalculate: boolean;
        hasPromotion: boolean;
        extraGuestCharge: number;
        extraGuests: number;
        guestPerRoom: number;
    };
    checkoutTimeAvailabilityWarning: string | null;
    isEditMode?: boolean;
    onCancelCheckin: () => void;
}

export const CheckinView = observer(({
    availableRooms,
    todayReservations,
    upcomingReservations,
    formData,
    checkinMode,
    lprCapturing,
    lprResult,
    lprError,
    onDismissLprError,
    onLprImageSelected,
    lprIpCameraEnabled,
    isValid,
    isSubmitting,
    onFormChange,
    onCheckinModeChange,
    onReservationSelect,
    onSubmit,
    onReset,
    error,
    calculateTotalAmount,
    // checkoutTimeAvailabilityWarning,
    isEditMode,
    onCancelCheckin,
}: CheckinViewProps) => {
    const lprFileInputRef = useRef<HTMLInputElement>(null);
    const lprProxyImgRef = useRef<HTMLImageElement>(null);

    const mountedRef = useRef<boolean>(true);
    const startCallIdRef = useRef<number>(0);

    const [mjpegUrl, setMjpegUrl] = useState<string | null>(null);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [capturedImageUrl, setCapturedImageUrl] = useState<string | null>(null);
    const [isFetchingSnapshot, setIsFetchingSnapshot] = useState(false);

    useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; }; }, []);

    const stopLprCamera = useCallback(() => {
        startCallIdRef.current++;
        setMjpegUrl(null);
        setCameraError(null);
    }, []);

    /** ปิดมุมมองกล้อง/ภาพแคป และกลับไปโหมด idle (ไม่เรียกจากขั้นตอนถ่ายภาพหลัง capture) */
    const closeLprViewport = useCallback(() => {
        stopLprCamera();
        setCapturedImageUrl(null);
    }, [stopLprCamera]);

    const startLprCamera = useCallback(() => {
        if (lprIpCameraEnabled !== true) return;
        startCallIdRef.current++;
        setCameraError(null);
        setCapturedImageUrl(null);
        setMjpegUrl(cameraService.getMjpegStreamUrl());
    }, [lprIpCameraEnabled]);

    // Auto-start เฉพาะเมื่อใช้กล้อง IP
    useEffect(() => {
        if (lprIpCameraEnabled !== true) return;
        startLprCamera();
    }, [lprIpCameraEnabled, startLprCamera]);

    // Stop stream on unmount
    useEffect(() => {
        mountedRef.current = true;
        const callIdRef = startCallIdRef;
        return () => { mountedRef.current = false; callIdRef.current++; };
    }, []);

    const captureLprFrameToFile = useCallback(async () => {
        if (lprIpCameraEnabled === true) {
            // กล้อง IP: ดึง snapshot คุณภาพสูงจาก API โดยตรง (CAMERA_SNAPSHOT_URL)
            // กล้องยังคงเปิดอยู่ระหว่าง fetch เพื่อให้ user เห็น overlay loading
            setIsFetchingSnapshot(true);
            try {
                const blob = await cameraService.fetchSnapshotBlob();
                const url = URL.createObjectURL(blob);
                stopLprCamera();
                setCapturedImageUrl(url);
                onLprImageSelected(new File([blob], `lpr-capture-${Date.now()}.jpg`, { type: 'image/jpeg' }));
            } catch (err) {
                const msg = err instanceof Error ? err.message : 'ไม่สามารถดึงภาพจากกล้องได้';
                setCameraError(msg);
            } finally {
                setIsFetchingSnapshot(false);
            }
        }
    }, [lprIpCameraEnabled, onLprImageSelected, stopLprCamera]);

    // Controller ได้ filter แล้ว ไม่ต้อง filter ซ้ำ
    // todayReservations = สามารถเช็คอินได้ตอนนี้
    // upcomingReservations = ยังเช็คอินไม่ได้ แต่ใกล้จะถึง
    const availableReservations = todayReservations;
    const allReservations = [...todayReservations, ...upcomingReservations];

    // LPR state machine: idle → streaming → captured
    const isLiveLpr = mjpegUrl !== null;
    const lprState: 'idle' | 'streaming' | 'captured' =
        isLiveLpr ? 'streaming' : capturedImageUrl ? 'captured' : 'idle';

    const totalAmount = formData.billingType === 'daily' ? ((calculateTotalAmount().amount || 0) / calculateTotalAmount().quantity || 0) : (
        calculateTotalAmount().amount || 0
    );
    const totalWithExtras = (calculateTotalAmount().amount || 0) + (calculateTotalAmount().extraGuestCharge || 0);
    const remainingAmount = totalWithExtras - Number(formData.roomPrice || 0) - Number(formData.reservationPrice || 0);

    const showForm = checkinMode === 'walk-in' || !!formData.reservationId;

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
            <Box sx={{
                width: '100%',
                maxWidth: 'none',
                p: { xs: 1, md: 2 },
                bgcolor: 'background.default',
                minHeight: '100vh',
            }}>
                {/* Header */}
                <Box sx={{ mb: { xs: 3, md: 4 } }}>
                    <Typography
                        variant="h4"
                        component="h1"
                        fontWeight={600}
                        gutterBottom
                        sx={{ fontSize: { xs: '1.625rem', md: '2.125rem' }, mb: { xs: 0.75, md: 1 } }}
                    >
                        เช็คอินลูกค้า
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        ลงทะเบียนลูกค้าเข้าพักจากการจองหรือ Walk-in
                    </Typography>
                </Box>

                {/* Mode: แท็บซ้าย Walk-in | ขวาเช็คอินจากการจอง */}
                <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: { xs: 2, md: 3 } }}>
                    <Tabs
                        value={checkinMode === 'walk-in' ? 0 : 1}
                        onChange={(_, newValue) => {
                            onCheckinModeChange(newValue === 0 ? 'walk-in' : 'reservation');
                        }}
                        sx={{
                            '& .MuiTab-root': {
                                textTransform: 'none',
                                minHeight: 48,
                            },
                        }}
                    >
                        <Tab
                            disabled={isEditMode}
                            label="Walk-in เช็คอิน"
                            icon={<WalkInIcon />}
                            iconPosition="start"
                        />
                        <Tab
                            disabled={isEditMode}
                            label={
                                <Box
                                    component="span"
                                    sx={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 1,
                                    }}
                                >
                                    <span>เช็คอินจากการจอง</span>
                                    {availableReservations.length > 0 && (
                                        <Chip
                                            label={availableReservations.length}
                                            size="small"
                                            sx={{
                                                height: 22,
                                                minWidth: 22,
                                                fontWeight: 'bold',
                                                bgcolor: 'error.main',
                                                color: 'white',
                                                '& .MuiChip-label': { px: 0.75 },
                                            }}
                                        />
                                    )}
                                </Box>
                            }
                            icon={<CalendarIcon />}
                            iconPosition="start"
                        />
                    </Tabs>
                </Box>

                <Grid container spacing={{ xs: 2, md: 3 }} alignItems="flex-start">
                    {/* Left Section - Reservation List or Form */}
                    <Grid size={{ xs: 12, md: 5 }}>
                        <Stack spacing={{ xs: 2, md: 2.5 }} sx={{ height: '100%' }}>
                            {/* Main Form Card */}
                            <Card sx={{ border: 'none', boxShadow: 'none', bgcolor: 'background.paper', flex: 1, borderRadius: 2 }}>
                                <CardContent sx={{ p: { xs: 1.25, md: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
                                    <Stack spacing={{ xs: 2, md: 2.5 }} sx={{ flex: 1 }}>
                                        {/* Reservation Selection - Inside Card */}
                                        {checkinMode === 'reservation' && (
                                            <Box>
                                                <Typography variant="body2" fontWeight={600} gutterBottom color="text.secondary">
                                                    เลือกการจองที่ต้องการเช็คอิน
                                                </Typography>

                                                {availableReservations.length === 0 ? (
                                                    <Alert severity="info" sx={{ mt: 1 }}>
                                                        <Typography variant="body2">
                                                            ไม่มีการจองที่ถึงเวลาเช็คอินในขณะนี้
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary">
                                                            เช็คอินได้เมื่อถึงเวลาจองเท่านั้น<br />
                                                        </Typography>
                                                    </Alert>
                                                ) : (
                                                    <Autocomplete
                                                        fullWidth
                                                        options={availableReservations}
                                                        value={availableReservations.find(r => r.id === formData.reservationId) || null}
                                                        onChange={(_, newValue) => {
                                                            onReservationSelect(newValue?.id || '');
                                                        }}
                                                        getOptionLabel={(option) => `${option.guest.name}  ห้อง ${option.room.roomNumber}`}
                                                        renderOption={(props, option) => {
                                                            // Extract key from props to avoid React warning
                                                            const { key, ...otherProps } = props;

                                                            return (
                                                                <Box key={key} component="li" {...otherProps}>
                                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                                                        <Box>
                                                                            <Typography variant="body2" fontWeight={500}>
                                                                                {option.guest.name} • ห้อง {option.room.roomNumber}
                                                                            </Typography>
                                                                            <Typography variant="caption" color="text.secondary">
                                                                                {option.bookingNumber} • {format(new Date(option.checkinTime), 'dd/MM HH:mm', { locale: th })} → {format(new Date(option.checkoutTime), 'HH:mm')}
                                                                            </Typography>
                                                                        </Box>
                                                                        <Chip
                                                                            label={option.billingType === 'daily' ? 'ค้างคืน' : (option.billingType === 'hourly' ? 'รายชั่วโมง' : 'รายชั่วคราว')}
                                                                            size="small"
                                                                            sx={{
                                                                                height: 22,
                                                                                fontSize: '0.7rem',
                                                                                fontWeight: 600,
                                                                            }}
                                                                        />
                                                                    </Box>
                                                                </Box>
                                                            );
                                                        }}
                                                        renderInput={(params) => (
                                                            <TextField
                                                                {...params}
                                                                placeholder="ค้นหาการจอง..."
                                                                sx={{
                                                                    mt: 1,
                                                                    '& .MuiOutlinedInput-notchedOutline': {
                                                                        borderColor: 'divider',
                                                                    },
                                                                }}
                                                            />
                                                        )}
                                                        noOptionsText="ไม่พบการจองที่ตรงกัน"
                                                        isOptionEqualToValue={(option, value) => option?.id === value.id}
                                                    />
                                                )}
                                            </Box>
                                        )}


                                        {(checkinMode === 'walk-in') && (
                                            <Grid container spacing={1}>
                                                <Grid size={12} sx={{ display: 'flex', alignItems: 'end', justifyContent: 'end' }}>
                                                    <Box sx={{
                                                        display: 'inline-flex',
                                                        gap: 0.5,
                                                        p: 0.5,
                                                        bgcolor: 'action.hover',
                                                        borderRadius: 1.5,
                                                        border: 1,
                                                        borderColor: 'divider',
                                                        opacity: isEditMode ? 0.5 : 1,
                                                        pointerEvents: isEditMode ? 'none' : 'auto',
                                                    }}>
                                                        <Box
                                                            onClick={() => !isEditMode && onFormChange('billingType', 'daily')}
                                                            sx={{
                                                                px: 2,
                                                                py: 0.5,
                                                                cursor: isEditMode ? 'not-allowed' : 'pointer',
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
                                                            onClick={() => !isEditMode && onFormChange('billingType', 'temporary')}
                                                            sx={{
                                                                px: 2,
                                                                py: 0.5,
                                                                cursor: isEditMode ? 'not-allowed' : 'pointer',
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

                                                </Grid>
                                            </Grid>)}

                                        {/* Room Selection - Only for Walk-in */}
                                        {checkinMode === 'walk-in' && (
                                            <Box>
                                                <Typography variant="body2" fontWeight={600} gutterBottom color="text.secondary">
                                                    ห้องพัก
                                                </Typography>

                                                {availableRooms.length === 0 ? (
                                                    <Alert severity="warning" sx={{ mt: 1 }}>
                                                        <Typography variant="body2" fontWeight={500}>
                                                            ไม่มีห้องว่างสำหรับ Walk-in
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary">
                                                            ห้องทั้งหมดถูกจองหรือยังไม่พร้อมใช้งาน
                                                        </Typography>
                                                    </Alert>
                                                ) : (
                                                    <Autocomplete
                                                        fullWidth
                                                        options={availableRooms}
                                                        disabled={isEditMode}
                                                        value={availableRooms.find(r => r?.id === formData.roomId) || null}
                                                        onChange={(_, newValue) => {
                                                            onFormChange('roomId', newValue?.id || '');
                                                        }}
                                                        getOptionLabel={(option) => `ห้อง ${option.roomNumber} (ชั้น ${option.floor})`}
                                                        renderOption={(props, option) => {
                                                            // Extract key from props to avoid React warning
                                                            const { key, ...otherProps } = props;

                                                            // Determine UI status based on room status
                                                            let uiStatus: string;
                                                            let statusColor: string;

                                                            // Status values from API are lowercase
                                                            const roomStatus = option.status.toLowerCase();
                                                            const cleanStatus = option.cleanStatus?.toLowerCase();

                                                            // Note: 'reserved' status removed from room.status
                                                            // Check from reservations instead
                                                            if (roomStatus === 'available') {
                                                                if (cleanStatus === 'dirty') {
                                                                    uiStatus = 'รอทำความสะอาด';
                                                                    statusColor = '#f59e0b'; // orange
                                                                } else if (cleanStatus === 'cleaning') {
                                                                    uiStatus = 'กำลังทำความสะอาด';
                                                                    statusColor = '#8b5cf6'; // purple
                                                                } else if (cleanStatus === 'clean' || cleanStatus === 'inspected') {
                                                                    uiStatus = 'ว่าง';
                                                                    statusColor = '#10b981'; // green
                                                                } else {
                                                                    // ถ้าไม่มี cleanStatus หรือเป็นค่าอื่น
                                                                    uiStatus = 'ว่าง';
                                                                    statusColor = '#10b981'; // green
                                                                }
                                                            } else if (roomStatus === 'occupied') {
                                                                uiStatus = 'มีลูกค้า';
                                                                statusColor = '#ef4444'; // red
                                                            } else if (roomStatus === 'maintenance') {
                                                                uiStatus = 'ซ่อมบำรุง';
                                                                statusColor = '#f97316'; // orange
                                                            } else {
                                                                uiStatus = 'ว่าง';
                                                                statusColor = '#10b981';
                                                            }

                                                            return (
                                                                <Box key={key} component="li" {...otherProps}>
                                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                                                        <Box>
                                                                            <Typography variant="body2" fontWeight={500}>
                                                                                • ห้อง {option.roomNumber}
                                                                            </Typography>
                                                                            <Typography variant="caption" color="text.secondary">
                                                                                ชั้น {option.floor} • {option.roomType?.name || 'N/A'}
                                                                            </Typography>
                                                                        </Box>
                                                                        <Chip
                                                                            label={uiStatus}
                                                                            size="small"
                                                                            sx={{
                                                                                height: 22,
                                                                                fontSize: '0.7rem',
                                                                                fontWeight: 600,
                                                                                bgcolor: `${statusColor}20`,
                                                                                color: statusColor,
                                                                                border: `1px solid ${statusColor}40`,
                                                                            }}
                                                                        />
                                                                    </Box>
                                                                </Box>
                                                            );
                                                        }}
                                                        renderInput={(params) => (
                                                            <TextField
                                                                {...params}
                                                                placeholder={`ค้นหาห้อง... (${availableRooms.length} ห้องว่าง)`}
                                                                required
                                                                sx={{
                                                                    '& .MuiOutlinedInput-notchedOutline': {
                                                                        borderColor: 'divider',
                                                                    },
                                                                }}
                                                            />
                                                        )}
                                                        noOptionsText="ไม่พบห้องที่ตรงกัน"
                                                        isOptionEqualToValue={(option, value) => option?.id === value.id}
                                                    />
                                                )}
                                            </Box>
                                        )}

                                        {showForm && (
                                            <>
                                                {/* Date & Time Display/Selection */}
                                                {checkinMode === 'reservation' ? (
                                                    // Show reservation times (checkin fixed, checkout editable for hourly)
                                                    <Box>
                                                        <Typography variant="body2" fontWeight={600} gutterBottom color="text.secondary">
                                                            เวลาเข้าพัก - ออก
                                                        </Typography>

                                                        {/* Check-in Time - Fixed from reservation */}
                                                        <Box sx={{
                                                            p: { xs: 1.25, md: 2 },
                                                            bgcolor: 'action.hover',
                                                            borderRadius: 1.5,
                                                            mb: 1.5,
                                                        }}>
                                                            <Typography variant="caption" color="text.secondary">
                                                                เช็คอิน (ตามการจอง)
                                                            </Typography>
                                                            <Typography variant="body1" fontWeight={600}>
                                                                {formData.checkinTime ? format(new Date(formData.checkinTime), 'dd/MM/yyyy HH:mm', { locale: th }) : '-'}
                                                            </Typography>
                                                        </Box>

                                                        {/* Check-out Time - Editable for hourly, fixed for daily */}
                                                        {formData.billingType === 'hourly' || formData.billingType === 'temporary' ? (
                                                            <Box>
                                                                <TimePicker
                                                                    disabled
                                                                    label="เวลาเช็คเอาต์"
                                                                    value={formData.checkoutTime}
                                                                    onChange={(newValue) => {
                                                                        if (newValue) onFormChange('checkoutTime', newValue);
                                                                    }}
                                                                    ampm={false}
                                                                    slotProps={{
                                                                        textField: {
                                                                            fullWidth: true,
                                                                            helperText: '',
                                                                            sx: {
                                                                                '& .MuiOutlinedInput-notchedOutline': {
                                                                                    borderColor: 'divider',
                                                                                },
                                                                            },
                                                                        },
                                                                    }}
                                                                />
                                                            </Box>
                                                        ) : (
                                                            <Box sx={{
                                                                p: { xs: 1.25, md: 2 },
                                                                bgcolor: 'action.hover',
                                                                borderRadius: 1.5,
                                                            }}>
                                                                <Typography variant="caption" color="text.secondary">
                                                                    เช็คเอาต์ (ตามการจอง)
                                                                </Typography>
                                                                <Typography variant="body1" fontWeight={600}>
                                                                    {formData.checkoutTime ? format(new Date(formData.checkoutTime), 'dd/MM/yyyy HH:mm', { locale: th }) : '-'}
                                                                </Typography>
                                                            </Box>
                                                        )}
                                                    </Box>
                                                ) : (
                                                    // Walk-in: Allow time selection
                                                    <>
                                                        {/* Date Selection */}
                                                        <Box>
                                                            <Typography variant="body2" fontWeight={600} gutterBottom color="text.secondary">
                                                                วันที่เข้าพัก
                                                            </Typography>
                                                            <Stack direction="row" spacing={1.5} alignItems="center">
                                                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                                                    <DatePicker
                                                                        value={formData.checkinTime}
                                                                        onChange={(newValue) => {
                                                                            if (newValue) onFormChange('checkinTime', newValue);
                                                                        }}
                                                                        disableFuture
                                                                        maxDate={(() => {
                                                                            const now = new Date();
                                                                            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                                                                            if (!formData.checkoutTime) return today;
                                                                            return formData.checkoutTime < today ? formData.checkoutTime : today;
                                                                        })()}
                                                                        views={["year", "month", "day"]}
                                                                        slotProps={{
                                                                            textField: {
                                                                                fullWidth: true,
                                                                                placeholder: 'เช็คอิน',
                                                                                sx: {
                                                                                    '& .MuiOutlinedInput-notchedOutline': {
                                                                                        borderColor: 'divider',
                                                                                    },
                                                                                },
                                                                            },
                                                                        }}
                                                                    />
                                                                </Box>
                                                                {formData.billingType === 'daily' && (
                                                                    <>
                                                                        <Typography variant="body2" color="text.disabled" sx={{ flexShrink: 0 }}>
                                                                            →
                                                                        </Typography>
                                                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                                                            <DatePicker
                                                                                value={formData.checkoutTime}
                                                                                onChange={(newValue) => {
                                                                                    if (newValue) onFormChange('checkoutTime', newValue);
                                                                                }}
                                                                                minDate={formData.checkinTime ? (() => {
                                                                                    const nextDay = new Date(formData.checkinTime);
                                                                                    nextDay.setDate(nextDay.getDate() + 1);
                                                                                    return nextDay;
                                                                                })() : undefined}
                                                                                slotProps={{
                                                                                    textField: {
                                                                                        fullWidth: true,
                                                                                        placeholder: 'เช็คเอาต์',
                                                                                        sx: {
                                                                                            '& .MuiOutlinedInput-notchedOutline': {
                                                                                                borderColor: 'divider',
                                                                                            },
                                                                                        },
                                                                                    },
                                                                                }}
                                                                            />
                                                                        </Box>
                                                                    </>
                                                                )}
                                                            </Stack>
                                                        </Box>

                                                        {/* Time Selection - For Hourly or Manual Override */}
                                                        {formData.billingType === 'hourly' || formData.billingType === 'temporary' && (
                                                            <Grid container spacing={1.5}>
                                                                <Grid size={6}>
                                                                    <Box>
                                                                        <Typography variant="body2" fontWeight={600} gutterBottom color="text.secondary">
                                                                            เวลาเช็คอิน
                                                                        </Typography>
                                                                        <TimePicker
                                                                            value={formData.checkinTime}
                                                                            onChange={(newValue) => {
                                                                                if (newValue) onFormChange('checkinTime', newValue);
                                                                            }}
                                                                            ampm={false}
                                                                            slotProps={{
                                                                                textField: {
                                                                                    fullWidth: true,
                                                                                    sx: {
                                                                                        '& .MuiOutlinedInput-notchedOutline': {
                                                                                            borderColor: 'divider',
                                                                                        },
                                                                                    },
                                                                                },
                                                                            }}
                                                                        />
                                                                    </Box>
                                                                </Grid>
                                                                <Grid size={6}>
                                                                    <Box>
                                                                        <Typography variant="body2" fontWeight={600} gutterBottom color="text.secondary">
                                                                            เวลาเช็คเอาท์
                                                                        </Typography>
                                                                        <TimePicker
                                                                            disabled
                                                                            value={formData.checkoutTime}
                                                                            ampm={false}
                                                                            slotProps={{
                                                                                textField: {
                                                                                    fullWidth: true,
                                                                                    sx: {
                                                                                        '& .MuiOutlinedInput-notchedOutline': {
                                                                                            borderColor: 'divider',
                                                                                        },
                                                                                    },
                                                                                },
                                                                            }}
                                                                        />
                                                                    </Box>
                                                                </Grid>


                                                            </Grid>
                                                        )}
                                                    </>
                                                )}

                                                {/* Guest Information */}
                                                <Box>
                                                    <Typography component={'div'} variant="body2" fontWeight={600} gutterBottom color="text.secondary">
                                                        ข้อมูลลูกค้า
                                                        {checkinMode === 'walk-in' && <Chip label="ไม่บังคับ" size="small" sx={{ ml: 1, height: 20 }} />}
                                                        {checkinMode === 'reservation' && <Chip label="จากการจอง (แก้ไขได้)" size="small" color="primary" sx={{ ml: 1, height: 20 }} />}
                                                    </Typography>
                                                    <Stack spacing={1.5}>
                                                        <Grid container spacing={1}>
                                                            <Grid size={{ xs: 6, md: 8 }}>
                                                                <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                                                                    ชื่อ-นามสกุล
                                                                </Typography>
                                                                <TextField
                                                                    fullWidth
                                                                    placeholder="ชื่อ-นามสกุล"
                                                                    value={formData.guestName || ''}
                                                                    onChange={(e) => onFormChange('guestName', e.target.value)}
                                                                    sx={{
                                                                        '& .MuiOutlinedInput-notchedOutline': {
                                                                            borderColor: 'divider',
                                                                        },
                                                                    }}
                                                                />
                                                            </Grid>
                                                            <Grid size={{ xs: 6, md: 4 }}>
                                                                <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                                                                    จำนวนผู้เข้าพัก
                                                                </Typography>
                                                                <TextField
                                                                    fullWidth
                                                                    type="number"
                                                                    placeholder="จำนวน"
                                                                    value={formData.numberOfGuests}
                                                                    onChange={(e) => onFormChange('numberOfGuests', parseInt(e.target.value) || 1)}
                                                                    inputProps={{ min: 1, max: 10 }}
                                                                    sx={{
                                                                        '& .MuiOutlinedInput-notchedOutline': {
                                                                            borderColor: 'divider',
                                                                        },
                                                                    }}
                                                                />
                                                            </Grid>
                                                        </Grid>

                                                        <Grid container spacing={1.5}>
                                                            <Grid size={6}>
                                                                <TextField
                                                                    fullWidth
                                                                    placeholder="เบอร์โทร"
                                                                    value={formData.guestPhone || ''}
                                                                    onChange={(e) => onFormChange('guestPhone', e.target.value)}
                                                                    sx={{
                                                                        '& .MuiOutlinedInput-notchedOutline': {
                                                                            borderColor: 'divider',
                                                                        },
                                                                    }}
                                                                />
                                                            </Grid>
                                                            <Grid size={6}>
                                                                <TextField
                                                                    fullWidth
                                                                    placeholder="อีเมล"
                                                                    value={formData.guestEmail || ''}
                                                                    onChange={(e) => onFormChange('guestEmail', e.target.value)}
                                                                    sx={{
                                                                        '& .MuiOutlinedInput-notchedOutline': {
                                                                            borderColor: 'divider',
                                                                        },
                                                                    }}
                                                                    error={!!error.field && error.field === 'guestEmail'}
                                                                    helperText={error.field === 'guestEmail' ? error.message : undefined}
                                                                />
                                                            </Grid>

                                                            <Grid size={{ xs: 12, md: 12 }}>
                                                                <TextField
                                                                    fullWidth
                                                                    placeholder="เลขบัตรประชาชน"
                                                                    value={formData.citizenId || ''}
                                                                    onChange={(e) => onFormChange('citizenId', e.target.value)}
                                                                    sx={{
                                                                        '& .MuiOutlinedInput-notchedOutline': {
                                                                            borderColor: 'divider',
                                                                        },
                                                                    }}
                                                                />
                                                            </Grid>

                                                            {checkinMode !== 'walk-in' &&
                                                                <Grid size={{ xs: 6, md: 6 }}>
                                                                    <TextField
                                                                        fullWidth
                                                                        disabled
                                                                        type="number"
                                                                        label="ราคาห้องที่จ่ายแล้ว (บาท)"
                                                                        placeholder="0"
                                                                        value={formData.reservationPrice ?? ''}
                                                                        sx={{
                                                                            '& .MuiOutlinedInput-notchedOutline': {
                                                                                borderColor: 'divider',
                                                                            },
                                                                        }}
                                                                        helperText=""
                                                                    />
                                                                </Grid>}

                                                            <Grid size={{ xs: 6, md: 6 }}>
                                                                <TextField
                                                                    fullWidth
                                                                    type="text"
                                                                    label="จำนวนเงินที่ได้รับ (บาท)"
                                                                    placeholder="0"
                                                                    value={formData.roomPrice ?? ''}
                                                                    onChange={(e) => {
                                                                        const value = e.target.value;
                                                                        if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                                                            onFormChange('roomPrice', value === '' ? 0 : Number(value));
                                                                        }
                                                                    }}
                                                                    sx={{
                                                                        '& .MuiOutlinedInput-notchedOutline': {
                                                                            borderColor: 'divider',
                                                                        },
                                                                    }}
                                                                    helperText=""
                                                                />
                                                            </Grid>

                                                            <Grid size={{ xs: 6, md: 6 }}>
                                                                <TextField
                                                                    fullWidth
                                                                    type="text"
                                                                    label="เงินมัดจำ (บาท)"
                                                                    placeholder="0"
                                                                    value={formData.depositAmount ?? ''}
                                                                    onChange={(e) => {
                                                                        const value = e.target.value;
                                                                        if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                                                            onFormChange('depositAmount', value === '' ? 0 : Number(value));
                                                                        }
                                                                    }}
                                                                    sx={{
                                                                        '& .MuiOutlinedInput-notchedOutline': {
                                                                            borderColor: 'divider',
                                                                        },
                                                                    }}
                                                                    helperText=""
                                                                />
                                                            </Grid>

                                                            <Grid size={{ xs: checkinMode !== 'walk-in' ? 6 : 12, md: checkinMode !== 'walk-in' ? 6 : 12 }}>
                                                                <FormControl fullWidth>
                                                                    <InputLabel>วิธีการชำระ</InputLabel>
                                                                    <Select
                                                                        value={formData.paymentMethod || 'cash'}
                                                                        onChange={(e) => onFormChange('paymentMethod', e.target.value as 'cash' | 'card' | 'transfer')}
                                                                        label="วิธีการชำระ"
                                                                    >
                                                                        <MenuItem value="cash">เงินสด</MenuItem>
                                                                        <MenuItem value="card">บัตรเครดิต/เดบิต</MenuItem>
                                                                        <MenuItem value="transfer">โอนเงิน</MenuItem>
                                                                    </Select>
                                                                </FormControl>
                                                            </Grid>
                                                        </Grid>

                                                        <TextField
                                                            fullWidth
                                                            placeholder="คำขอพิเศษหรือหมายเหตุ"
                                                            value={formData.specialRequests || ''}
                                                            onChange={(e) => onFormChange('specialRequests', e.target.value)}
                                                            multiline
                                                            rows={2}
                                                            sx={{
                                                                '& .MuiOutlinedInput-notchedOutline': {
                                                                    borderColor: 'divider',
                                                                },
                                                            }}
                                                        />

                                                        {/* Tax Invoice / Company Information */}
                                                        <Box sx={{ mt: 2 }}>
                                                            <Grid container spacing={1.5}>
                                                                <Grid size={12}>
                                                                    <FormControlLabel
                                                                        control={
                                                                            <Checkbox
                                                                                checked={formData.isTaxInvoiceRequired || false}
                                                                                onChange={(e) => onFormChange('isTaxInvoiceRequired', e.target.checked)}
                                                                            />
                                                                        }
                                                                        label="ออกใบกำกับภาษี / ข้อมูลบริษัท"
                                                                    />
                                                                </Grid>

                                                                {formData.isTaxInvoiceRequired && (
                                                                    <>
                                                                        <Grid size={{ xs: 12, sm: 6 }}>
                                                                            <TextField
                                                                                fullWidth
                                                                                label="ชื่อบริษัท"
                                                                                value={formData.companyName || ''}
                                                                                onChange={(e) => onFormChange('companyName', e.target.value)}
                                                                                sx={{
                                                                                    '& .MuiOutlinedInput-notchedOutline': {
                                                                                        borderColor: 'divider',
                                                                                    },
                                                                                }}
                                                                            />
                                                                        </Grid>
                                                                        <Grid size={{ xs: 12, sm: 6 }}>
                                                                            <TextField
                                                                                fullWidth
                                                                                label="เลขประจำตัวผู้เสียภาษี"
                                                                                value={formData.taxId || ''}
                                                                                onChange={(e) => onFormChange('taxId', e.target.value)}
                                                                                sx={{
                                                                                    '& .MuiOutlinedInput-notchedOutline': {
                                                                                        borderColor: 'divider',
                                                                                    },
                                                                                }}
                                                                            />
                                                                        </Grid>
                                                                        <Grid size={12}>
                                                                            <AddressAutocomplete
                                                                                address={formData.address || ''}
                                                                                subDistrict={formData.subDistrict || ''}
                                                                                district={formData.district || ''}
                                                                                province={formData.province || ''}
                                                                                zipCode={formData.zipCode || ''}
                                                                                onChange={(address: AddressSearchResult) => {
                                                                                    onFormChange('address', address.address || '');
                                                                                    onFormChange('subDistrict', address.subDistrict);
                                                                                    onFormChange('district', address.district);
                                                                                    onFormChange('province', address.province);
                                                                                    onFormChange('zipCode', address.zipCode.toString());
                                                                                }}
                                                                            />
                                                                        </Grid>
                                                                    </>
                                                                )}
                                                            </Grid>
                                                        </Box>
                                                    </Stack>
                                                </Box>
                                            </>
                                        )}

                                        {!showForm && availableReservations.length > 0 && (
                                            <Alert severity="info" sx={{ mt: 2 }}>
                                                <Typography fontWeight={500} variant="body2">
                                                    กรุณาเลือกการจองที่ต้องการเช็คอิน
                                                </Typography>
                                            </Alert>
                                        )}
                                    </Stack>
                                </CardContent>
                            </Card>
                        </Stack>
                    </Grid>

                    {/* Right col: LPR + Summary */}
                    <Grid size={{ xs: 12, md: 7 }}>
                        <Grid container spacing={{ xs: 2, md: 3 }} sx={{ height: '100%' }} alignItems="stretch">

                            {/* LPR Camera */}
                            <Grid size={{ xs: 12, md: 6 }}>
                                <Card sx={{
                                    border: 'none',
                                    borderColor: 'divider',
                                    boxShadow: 'none',
                                    bgcolor: 'background.paper',
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                }}>
                                    {/* Hidden inputs */}
                                    <input
                                        ref={lprFileInputRef}
                                        type="file"
                                        accept="image/*"
                                        hidden
                                        onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            e.target.value = '';
                                            if (f) {
                                                stopLprCamera();
                                                setCapturedImageUrl(URL.createObjectURL(f));
                                                onLprImageSelected(f);
                                            }
                                        }}
                                    />
                                    {/* Card Header */}
                                    <Box sx={{
                                        px: 2.5, pt: 2, pb: 1.5,
                                        display: 'flex', alignItems: 'center', gap: 1.5,
                                    }}>
                                        <Box sx={{
                                            width: 36, height: 36, borderRadius: 1.5,
                                            bgcolor: lprState === 'streaming' ? 'error.main' : lprState === 'captured' ? 'success.main' : 'primary.main',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            flexShrink: 0, transition: 'background-color 0.3s',
                                        }}>
                                            <CarIcon sx={{ fontSize: 19, color: 'white' }} />
                                        </Box>
                                        <Box sx={{ minWidth: 0, flex: 1 }}>
                                            <Typography variant="body2" fontWeight={700} lineHeight={1.3}>
                                                ป้ายทะเบียนรถ
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem', lineHeight: 1.3 }}>
                                                ถ่ายเพื่ออ่านป้ายอัตโนมัติ
                                            </Typography>
                                        </Box>
                                        {lprState === 'streaming' && (
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                                                <Box sx={{
                                                    width: 6, height: 6, borderRadius: '50%',
                                                    bgcolor: 'error.main',
                                                    '@keyframes blink': {
                                                        '0%, 100%': { opacity: 1 },
                                                        '50%': { opacity: 0.2 },
                                                    },
                                                    animation: 'blink 1.4s ease-in-out infinite',
                                                }} />
                                                <Typography variant="caption" sx={{
                                                    color: 'error.main', fontWeight: 700,
                                                    fontSize: '0.65rem', letterSpacing: 0.8,
                                                }}>
                                                    LIVE
                                                </Typography>
                                            </Box>
                                        )}
                                        {lprState === 'captured' && lprResult && (
                                            <CheckIcon sx={{ fontSize: 18, color: 'success.main', flexShrink: 0 }} />
                                        )}
                                    </Box>

                                    <Divider />

                                    {/* Card Body */}
                                    <Box sx={{ flex: 1, p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}>

                                        {/* ── License plate input — always on top ── */}
                                        <Box>
                                            <Typography variant="caption" color="text.secondary" fontWeight={500} sx={{ mb: 0.75, display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                                ป้ายทะเบียน
                                            </Typography>
                                            <TextField
                                                fullWidth
                                                placeholder="เช่น กข-1234 กรุงเทพ"
                                                value={formData.licensePlate || ''}
                                                onChange={(e) => onFormChange('licensePlate', e.target.value)}
                                                InputProps={{
                                                    sx: { fontWeight: 600, fontSize: '1rem', letterSpacing: 0.5 },
                                                    endAdornment: formData.licensePlate ? (
                                                        <InputAdornment position="end">
                                                            <IconButton size="small" onClick={() => onFormChange('licensePlate', '')} edge="end">
                                                                <ClearIcon fontSize="small" />
                                                            </IconButton>
                                                        </InputAdornment>
                                                    ) : undefined,
                                                }}
                                                sx={{ '& .MuiOutlinedInput-notchedOutline': { borderColor: 'divider' } }}
                                            />
                                        </Box>

                                        {/* ── Viewport: โครงเดิมตลอด — idle แสดงจอปิด, สตรีม/แคปแสดงภาพ ── */}
                                        <Box sx={{
                                            borderRadius: 1.5, overflow: 'hidden',
                                            position: 'relative', bgcolor: '#000',
                                            aspectRatio: '4/3',
                                            flexShrink: 0,
                                        }}>
                                            {lprState === 'idle' && lprIpCameraEnabled === false && (
                                                <Box sx={{
                                                    position: 'absolute', inset: 0,
                                                    display: 'flex', flexDirection: 'column',
                                                    alignItems: 'center', justifyContent: 'center', gap: 1.5,
                                                    bgcolor: 'rgba(0,0,0,0.85)',
                                                }}>
                                                    <VideocamOffIcon sx={{ fontSize: 40, color: 'rgba(239,83,80,0.7)' }} />
                                                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', textAlign: 'center', px: 2 }}>
                                                        ไม่พบกล้อง IP ในระบบ
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', textAlign: 'center', px: 2, fontSize: '0.6rem' }}>
                                                        ตรวจสอบ CAMERA_STREAM_URL
                                                    </Typography>
                                                </Box>
                                            )}
                                            {lprState === 'idle' && lprIpCameraEnabled === null && (
                                                <Box sx={{
                                                    position: 'absolute', inset: 0,
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    bgcolor: 'rgba(0,0,0,0.85)',
                                                }}>
                                                    <CircularProgress size={28} sx={{ color: 'rgba(255,255,255,0.4)' }} />
                                                </Box>
                                            )}
                                            {lprState === 'idle' && lprIpCameraEnabled === true && (
                                                <Box sx={{
                                                    position: 'absolute', inset: 0,
                                                    display: 'flex', flexDirection: 'column',
                                                    alignItems: 'center', justifyContent: 'center', gap: 1.5,
                                                    bgcolor: 'rgba(0,0,0,0.92)',
                                                }}>
                                                    <VideocamOffIcon sx={{ fontSize: 40, color: 'rgba(255,255,255,0.35)' }} />
                                                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', textAlign: 'center', px: 2 }}>
                                                        กล้องปิดอยู่
                                                    </Typography>
                                                </Box>
                                            )}
                                            {/* Live feed: MJPEG — browser ต่อสายครั้งเดียว ไม่ต้องมี JS loop */}
                                            {lprState === 'streaming' && lprIpCameraEnabled === true && (
                                                <Box
                                                    component="img"
                                                    ref={lprProxyImgRef}
                                                    src={mjpegUrl ?? undefined}
                                                    alt=""
                                                    onError={() => {
                                                        setCameraError('ไม่สามารถเชื่อมต่อกล้องได้ ตรวจสอบ RTSP URL');
                                                        setMjpegUrl(null);
                                                    }}
                                                    sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                                />
                                            )}

                                            {/* Captured image */}
                                            {lprState === 'captured' && capturedImageUrl && (
                                                <Box
                                                    component="img"
                                                    src={capturedImageUrl}
                                                    alt="ป้ายทะเบียน"
                                                    sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                                                />
                                            )}

                                            {/* Aiming reticle (streaming only) */}
                                            {lprState === 'streaming' && !lprCapturing && (
                                                <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                                                    {/* corner brackets */}
                                                    {([
                                                        { top: '20%', left: '10%', borderTop: '2px solid rgba(255,255,255,0.75)', borderLeft: '2px solid rgba(255,255,255,0.75)' },
                                                        { top: '20%', right: '10%', borderTop: '2px solid rgba(255,255,255,0.75)', borderRight: '2px solid rgba(255,255,255,0.75)' },
                                                        { bottom: '20%', left: '10%', borderBottom: '2px solid rgba(255,255,255,0.75)', borderLeft: '2px solid rgba(255,255,255,0.75)' },
                                                        { bottom: '20%', right: '10%', borderBottom: '2px solid rgba(255,255,255,0.75)', borderRight: '2px solid rgba(255,255,255,0.75)' },
                                                    ] as const).map((s, i) => (
                                                        <Box key={i} sx={{ position: 'absolute', width: 22, height: 22, ...s }} />
                                                    ))}
                                                    <Typography variant="caption" sx={{
                                                        position: 'absolute', bottom: '12%', left: 0, right: 0,
                                                        textAlign: 'center', color: 'rgba(255,255,255,0.5)',
                                                        fontSize: '0.65rem', letterSpacing: 0.3,
                                                    }}>
                                                        จัดป้ายทะเบียนให้อยู่ในกรอบ
                                                    </Typography>
                                                </Box>
                                            )}

                                            {/* Snapshot fetch loading overlay */}
                                            {isFetchingSnapshot && (
                                                <Box sx={{
                                                    position: 'absolute', inset: 0,
                                                    bgcolor: 'rgba(0,0,0,0.60)',
                                                    backdropFilter: 'blur(3px)',
                                                    display: 'flex', flexDirection: 'column',
                                                    alignItems: 'center', justifyContent: 'center', gap: 1.5,
                                                }}>
                                                    <CircularProgress size={36} thickness={3} sx={{ color: 'white' }} />
                                                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 600, letterSpacing: 0.3 }}>
                                                        กำลังถ่ายภาพ...
                                                    </Typography>
                                                </Box>
                                            )}

                                            {/* OCR loading overlay on captured image */}
                                            {lprCapturing && (
                                                <Box sx={{
                                                    position: 'absolute', inset: 0,
                                                    bgcolor: 'rgba(0,0,0,0.55)',
                                                    backdropFilter: 'blur(2px)',
                                                    display: 'flex', flexDirection: 'column',
                                                    alignItems: 'center', justifyContent: 'center', gap: 1.5,
                                                }}>
                                                    <CircularProgress size={32} thickness={3} sx={{ color: 'white' }} />
                                                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', fontWeight: 500 }}>
                                                        กำลังวิเคราะห์ป้าย...
                                                    </Typography>
                                                </Box>
                                            )}
                                        </Box>

                                        {/* ── แจ้งเตือนให้ตรวจสอบป้ายทะเบียน หลัง LPR ─── */}
                                        {lprState === 'captured' && (
                                            <Alert
                                                severity="warning"
                                                sx={{ py: 0.5, fontSize: '0.78rem' }}
                                            >
                                                กรุณาตรวจสอบว่าป้ายทะเบียนในช่องตรงกับรูปที่แนบ
                                            </Alert>
                                        )}

                                        {/* ── แถบควบคุมเดิมทุกสถานะ — ปุ่มหลัก + แนบรูป + ไอคอนเปิด/ปิดกล้อง ── */}
                                        <Stack
                                            direction="row"
                                            spacing={1}
                                            alignItems="center"
                                            sx={{
                                                '& .MuiButtonBase-root': { transition: 'none' },
                                            }}
                                        >
                                            <span style={{ flex: 1, minWidth: 0 }}>
                                                <Button
                                                    fullWidth
                                                    variant="contained"
                                                    size="medium"
                                                    disableElevation
                                                    startIcon={<CameraIcon />}
                                                    onClick={() => {
                                                        if (lprState === 'streaming') {
                                                            void captureLprFrameToFile();
                                                        } else if (lprState === 'captured') {
                                                            if (lprIpCameraEnabled === true) {
                                                                void startLprCamera();
                                                            } else {
                                                                closeLprViewport();
                                                            }
                                                        }
                                                    }}
                                                    disabled={
                                                        lprState === 'idle' ||
                                                        lprCapturing ||
                                                        isFetchingSnapshot ||
                                                        lprIpCameraEnabled === null
                                                    }
                                                    sx={(theme) => ({
                                                        textTransform: 'none',
                                                        borderRadius: 1.5,
                                                        fontWeight: 600,
                                                        width: '100%',
                                                        transition: 'none',
                                                        '&.Mui-disabled': {
                                                            transition: 'none',
                                                            opacity: 1,
                                                            color: theme.palette.action.disabled,
                                                            backgroundColor: alpha(theme.palette.primary.main, 0.36),
                                                        },
                                                    })}
                                                >
                                                    {lprState === 'captured' ? 'ดูกล้อง' : 'ถ่ายภาพ'}
                                                </Button>
                                            </span>
                                            <Tooltip
                                                title={
                                                    lprIpCameraEnabled === false || lprState !== 'idle'
                                                        ? 'แนบรูป'
                                                        : 'เปิดภาพสดจากไอคอนกล้องก่อน'
                                                }
                                            >
                                                <span>
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => lprFileInputRef.current?.click()}
                                                        disabled={
                                                            (lprIpCameraEnabled === true && lprState === 'idle') ||
                                                            lprCapturing ||
                                                            lprIpCameraEnabled === null
                                                        }
                                                        sx={(theme) => ({
                                                            border: '1px solid',
                                                            borderColor: 'divider',
                                                            borderRadius: 1.5,
                                                            transition: 'none',
                                                            '&.Mui-disabled': {
                                                                transition: 'none',
                                                                opacity: 1,
                                                                color: theme.palette.action.disabled,
                                                                borderColor: theme.palette.divider,
                                                            },
                                                        })}
                                                    >
                                                        <ImageIcon fontSize="small" />
                                                    </IconButton>
                                                </span>
                                            </Tooltip>
                                            <Tooltip title={lprState === 'idle' ? 'เปิดกล้อง' : 'ปิดกล้อง'}>
                                                <span>
                                                    <IconButton
                                                        size="small"
                                                        onClick={
                                                            lprState === 'idle'
                                                                ? () => void startLprCamera()
                                                                : closeLprViewport
                                                        }
                                                        disabled={lprCapturing || lprIpCameraEnabled === null}
                                                        color={lprState === 'idle' ? 'primary' : 'default'}
                                                        sx={(theme) => ({
                                                            border: '1px solid',
                                                            borderColor: 'divider',
                                                            borderRadius: 1.5,
                                                            transition: 'none',
                                                            '&.Mui-disabled': {
                                                                transition: 'none',
                                                                opacity: 1,
                                                                color: theme.palette.action.disabled,
                                                                borderColor: theme.palette.divider,
                                                            },
                                                        })}
                                                    >
                                                        {lprState === 'idle' ? (
                                                            <VideocamIcon fontSize="small" />
                                                        ) : (
                                                            <VideocamOffIcon fontSize="small" />
                                                        )}
                                                    </IconButton>
                                                </span>
                                            </Tooltip>
                                        </Stack>

                                        {/* ── Error alerts ── */}
                                        {lprError && (
                                            <Alert severity="error" sx={{ py: 0.5 }} onClose={onDismissLprError}>
                                                <Typography variant="caption" fontWeight={500}>{lprError}</Typography>
                                            </Alert>
                                        )}
                                        {cameraError && (
                                            <Alert severity="warning" sx={{ py: 0.5 }} onClose={() => setCameraError(null)}>
                                                <Typography variant="caption" fontWeight={500}>{cameraError}</Typography>
                                            </Alert>
                                        )}

                                    </Box>
                                </Card>
                            </Grid>

                            {/* Summary & Actions */}
                            <Grid size={{ xs: 12, md: 6 }}>
                                <Stack spacing={{ xs: 1.5, md: 2 }} sx={{ height: '100%' }}>
                                    <Card sx={{ border: 'none', boxShadow: 'none', bgcolor: 'background.paper', display: 'flex', flexDirection: 'column', borderRadius: 2 }}>
                                        <CardContent sx={{ p: { xs: 1.25, md: 2.5 }, flex: 1 }}>
                                            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                                                สรุปรายการ
                                            </Typography>

                                            {/* Check-in Info */}
                                            <Box sx={{ mt: 2, p: { xs: 1.25, md: 1.5 }, bgcolor: 'action.hover', borderRadius: 1.5 }}>
                                                <Stack spacing={1}>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                        <Typography variant="caption" color="text.secondary">ห้องพัก</Typography>
                                                        <Typography variant="body2" fontWeight={600}>
                                                            {formData.roomId
                                                                ? `ห้อง ${allReservations.find(r => r.id === formData.reservationId)?.room.roomNumber || availableRooms.find(r => r?.id === formData.roomId)?.roomNumber || '-'}`
                                                                : '-'}
                                                        </Typography>
                                                    </Box>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                        <Typography variant="caption" color="text.secondary">ประเภท</Typography>
                                                        <Typography variant="body2" fontWeight={600} color="primary.main">
                                                            {formData.billingType === 'daily' ? 'ค้างคืน' : (formData.billingType === 'hourly' ? 'รายชั่วโมง' : 'ชั่วคราว')}
                                                        </Typography>
                                                    </Box>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                        <Typography variant="caption" color="text.secondary">เข้าพัก</Typography>
                                                        <Typography variant="body2" fontWeight={600} align="right">
                                                            {formData.billingType === 'hourly' && formData.checkinTime
                                                                ? format(new Date(formData.checkinTime), 'dd/MM HH:mm', { locale: th })
                                                                : formData.billingType === 'hourly' && checkinMode === 'walk-in'
                                                                    ? format(new Date(), 'dd/MM HH:mm', { locale: th })
                                                                    : formData.checkinTime && formData.checkoutTime
                                                                        ? `${format(formData.checkinTime, 'dd/MM')} - ${format(formData.checkoutTime, 'dd/MM')}`
                                                                        : '-'}
                                                        </Typography>
                                                    </Box>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                        <Typography variant="caption" color="text.secondary">ลูกค้า</Typography>
                                                        <Typography variant="body2" fontWeight={600}>{formData.guestName || '-'}</Typography>
                                                    </Box>
                                                </Stack>
                                            </Box>

                                            <Divider sx={{ my: 2 }} />

                                            {/* Expenses */}
                                            <Stack spacing={1}>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                        <Typography variant="body2" color="text.secondary">ราคาห้อง</Typography>
                                                        {calculateTotalAmount().hasPromotion && (
                                                            <Chip
                                                                label="PROMOTION"
                                                                size="small"
                                                                sx={{
                                                                    height: 18,
                                                                    fontSize: '0.65rem',
                                                                    fontWeight: 700,
                                                                    bgcolor: 'error.main',
                                                                    color: 'white',
                                                                    '& .MuiChip-label': { px: 0.75 }
                                                                }}
                                                            />
                                                        )}
                                                    </Box>
                                                    <Typography variant="body2">{Math.round(totalAmount).toLocaleString('th-TH')} บ.</Typography>
                                                </Box>
                                                {formData.billingType === 'daily' && (
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                        <Typography variant="body2" color="text.secondary">จำนวน</Typography>
                                                        <Typography variant="body2">{calculateTotalAmount().quantity} {calculateTotalAmount().unit}</Typography>
                                                    </Box>
                                                )}
                                                {calculateTotalAmount().extraGuestCharge > 0 && (
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <Typography variant="body2" color="warning.main" sx={{ fontSize: '0.85rem' }}>
                                                            ค่าผู้เข้าพักเกิน ({calculateTotalAmount().extraGuests} คน)
                                                        </Typography>
                                                        <Typography variant="body2" color="warning.main" fontWeight={600}>
                                                            {Math.round(calculateTotalAmount().extraGuestCharge).toLocaleString('th-TH')} บ.
                                                        </Typography>
                                                    </Box>
                                                )}
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography variant="body2" fontWeight={600}>ยอดรวม</Typography>
                                                    <Typography variant="body2" fontWeight={600}>{Math.round((calculateTotalAmount().amount || 0) + (calculateTotalAmount().extraGuestCharge || 0)).toLocaleString('th-TH')} บ.</Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', color: 'success.main' }}>
                                                    <Typography variant="body2">ชำระแล้ว</Typography>
                                                    <Typography variant="body2">{Math.round(Number(formData.reservationPrice || 0) + Number(formData.roomPrice || 0)).toLocaleString('th-TH')} บ.</Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography variant="body2">มัดจำ</Typography>
                                                    <Typography variant="body2">{Math.round(Number(formData.depositAmount || 0)).toLocaleString('th-TH')} บ.</Typography>
                                                </Box>

                                                <Box sx={{ mt: 1, p: 0, bgcolor: remainingAmount > 0 ? 'error.lighter' : 'success.lighter', borderRadius: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <Typography variant="subtitle2" fontWeight={700} color={remainingAmount > 0 ? 'error.main' : 'success.main'}>
                                                        {remainingAmount > 0 ? 'ค้างชำระ' : (remainingAmount === 0 ? 'ชำระครบแล้ว' : 'คืนเงิน')}
                                                    </Typography>
                                                    <Typography variant="h6" fontWeight={700} color={remainingAmount > 0 ? 'error.main' : 'success.main'}>
                                                        {Math.round(Math.abs(remainingAmount)).toLocaleString('th-TH')} บ.
                                                    </Typography>
                                                </Box>
                                            </Stack>
                                        </CardContent>

                                        {/* Actions Footer */}
                                        <Box sx={{ p: { xs: 1.25, md: 2.5 }, pt: 0 }}>
                                            {!isValid && (
                                                <Alert severity="warning" sx={{ mb: 2, py: 1 }} icon={false}>
                                                    <Typography component={'div'} variant="body2" fontWeight={500} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                        <WarningAmberIcon
                                                            color='warning'
                                                            fontSize="small" /> กรุณาเลือกห้องและระบุวันที่
                                                    </Typography>
                                                </Alert>
                                            )}

                                            <Stack spacing={1.5}>
                                                <Button
                                                    fullWidth
                                                    variant="contained"
                                                    size="large"
                                                    startIcon={isEditMode ? <EditIcon /> : <LoginIcon />}
                                                    onClick={onSubmit}
                                                    disabled={!isValid || isSubmitting}
                                                    sx={{
                                                        py: 1.5,
                                                        fontWeight: 600,
                                                        textTransform: 'none',
                                                        borderRadius: 2,
                                                        boxShadow: 'none',
                                                        '&:hover': {
                                                            boxShadow: 'none',
                                                        },
                                                    }}
                                                >
                                                    {isEditMode ? (isSubmitting ? 'กำลังแก้ไข...' : 'แก้ไขข้อมูลเช็คอิน') : (isSubmitting ? 'กำลังเช็คอิน...' : 'เช็คอินลูกค้า')}
                                                </Button>

                                                {isEditMode ?
                                                    <Button
                                                        fullWidth
                                                        variant="outlined"
                                                        color="error"
                                                        startIcon={<CancelIcon />}
                                                        onClick={onCancelCheckin}
                                                        disabled={isSubmitting}
                                                        sx={{
                                                            textTransform: 'none',
                                                            borderRadius: 2,
                                                            borderColor: 'error.main',
                                                            color: 'error.main',
                                                            '&:hover': {
                                                                borderColor: 'error.dark',
                                                                bgcolor: 'error.lighter',
                                                            }
                                                        }}
                                                    >
                                                        ยกเลิกเช็คอิน
                                                    </Button>

                                                    :

                                                    <Button
                                                        fullWidth
                                                        variant="outlined"
                                                        startIcon={<RefreshIcon />}
                                                        onClick={onReset}
                                                        disabled={isSubmitting}
                                                        sx={{
                                                            textTransform: 'none',
                                                            borderRadius: 2,
                                                            borderColor: 'divider',
                                                        }}
                                                    >
                                                        ล้างฟอร์ม
                                                    </Button>
                                                }

                                            </Stack>
                                        </Box>
                                    </Card>
                                </Stack>
                            </Grid>

                        </Grid>{/* end inner Grid: LPR + Summary */}
                    </Grid>{/* end outer right col */}
                </Grid >
            </Box >
        </LocalizationProvider >
    );
});
