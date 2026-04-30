import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Box,
    Typography,
    Chip,
    Card,
    CardContent,
    IconButton,
    Avatar,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Menu,
    Tooltip,
    alpha,
    Stack,
    useMediaQuery,
} from '@mui/material';
import { useTheme, type Theme } from '@mui/material/styles';
import Grid from '@mui/material/Grid2';
import {
    Hotel,
    Person,
    CalendarToday,
    DirectionsCar,
    Phone,
    Email,
    CleaningServices,
    Edit,
    Save,
    Cancel,
    Login,
    Logout,
    Build,
    SwapHoriz,
    EventAvailable,
    Block,
    Delete,
    AcUnit,
    EditCalendar,
} from '@mui/icons-material';
import { getStatusColor, getStatusText, getUIRoomStatus } from '@/constants/FrontDesk/roomStatus';
import type { RoomWithDetails } from '@/stores';
import type { QuickActionType } from '@/stores/roomManagementStore';
import { useSnackbar } from 'notistack';
import { roomsService } from '@/features/FrontDesk/Services/roomsService';
import ExtraChargesList from '@/components/ExtraCharges/ExtraChargesList';
import { BillingType } from '@hms/shared';
import MoreVertIcon from '@mui/icons-material/MoreVert';


// Icon mapping helper
const getIconComponent = (iconName: string) => {
    const icons: Record<string, React.ReactNode> = {
        'Login': <Login fontSize="small" />,
        'EditDocument': <EditCalendar fontSize="small" />,
        'Logout': <Logout fontSize="small" />,
        'CalendarToday': <CalendarToday fontSize="small" />,
        'Build': <Build fontSize="small" />,
        'SwapHoriz': <SwapHoriz fontSize="small" />,
        'EventAvailable': <EventAvailable fontSize="small" />,
        'Block': <Block fontSize="small" />,
        'CleaningServices': <CleaningServices fontSize="small" />,
        'Edit': <Edit fontSize="small" />,
        'Delete': <Delete fontSize="small" />,
        'AcUnitIcon': <AcUnit fontSize="small" />,
    };
    return icons[iconName] || null;
};

const resolveActionColor = (theme: Theme, color?: string) => {
    const key = (color || 'primary').trim();
    const palette = theme.palette as unknown as Record<string, { main?: string; } | undefined>;
    return palette[key]?.main ?? key;
};

interface RoomDetailModalProps {
    open: boolean;
    room: RoomWithDetails | null;
    quickActions: QuickActionType[];
    onClose: () => void;
    onActionClick: (action: QuickActionType, room: RoomWithDetails) => void;
    onRoomUpdated?: () => void;
}

const RoomDetailModal: React.FC<RoomDetailModalProps> = ({
    open,
    room,
    quickActions,
    onClose,
    onActionClick,
    onRoomUpdated,
}) => {
    const theme = useTheme();
    const isNarrowScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const { enqueueSnackbar } = useSnackbar();
    const [isEditMode, setIsEditMode] = useState(false);
    const [editFormData, setEditFormData] = useState({
        number: '',
        floor: 0,
        roomTypeId: '',
    });
    const [isSaving, setIsSaving] = useState(false);
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

    const handleOpenMenu = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleCloseMenu = () => {
        setAnchorEl(null);
    };

    const handleActionClick = (action: QuickActionType) => {
        handleCloseMenu();
        onActionClick(action, room!);
        onClose();
    };

    useEffect(() => {
        if (room && open) {
            setEditFormData({
                number: room.number,
                floor: room.floor,
                roomTypeId: room.roomTypeId || '',
            });
            setIsEditMode(false);
        }
    }, [room, open]);

    if (!room) return null;

    const uiStatus = getUIRoomStatus(room);
    const statusColor = getStatusColor(uiStatus);
    const statusText = getStatusText(uiStatus);

    // Filter available actions for this room
    const availableActions = quickActions.filter(action =>
        !action.condition || action.condition(room)
    );
    const primaryActions = availableActions.filter(a => a.id === 'checkin' || a.id === 'checkout');
    const otherActions = availableActions.filter(a => a.id !== 'checkin' && a.id !== 'checkout');

    const handleCancelEdit = () => {
        setIsEditMode(false);
        setEditFormData({
            number: room.number,
            floor: room.floor,
            roomTypeId: room.roomTypeId || '',
        });
    };

    const handleSaveEdit = async () => {
        try {
            setIsSaving(true);
            await roomsService.update(room.id, {
                number: editFormData.number,
                floor: editFormData.floor,
                roomTypeId: editFormData.roomTypeId,
            });
            enqueueSnackbar('บันทึกข้อมูลห้องสำเร็จ', { variant: 'success' });
            setIsEditMode(false);
            if (onRoomUpdated) {
                onRoomUpdated();
            }
        } catch (error) {
            enqueueSnackbar(
                error instanceof Error ? error.message : 'เกิดข้อผิดพลาดในการบันทึกข้อมูล',
                { variant: 'error' }
            );
        } finally {
            setIsSaving(false);
        }
    };

    const formatDate = (date: string | Date) => {
        return new Date(date).toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const roomType = room.roomType;
    const nightlyPrice = roomType?.promotionBasePrice && roomType?.promotionBasePrice > 0 ? roomType?.promotionBasePrice : (roomType?.basePrice ?? 0);
    const tempPrice = roomType?.promotionTemporaryPrice && roomType?.promotionTemporaryPrice > 0 ? roomType?.promotionTemporaryPrice : (roomType?.temporaryPrice ?? 0);
    const hourlyPrice = roomType?.promotionPricePerHour && roomType?.promotionPricePerHour > 0 ? roomType?.promotionPricePerHour : (roomType?.pricePerHour ?? 0);

    const isPromotionNightlyPrice = roomType?.promotionBasePrice && roomType?.promotionBasePrice > 0;
    const isPromotionTempPrice = roomType?.promotionTemporaryPrice && roomType?.promotionTemporaryPrice > 0;
    const isPromotionHourlyPrice = roomType?.promotionPricePerHour && roomType?.promotionPricePerHour > 0;

    // Desktop: keep the original modal sizing/layout (as provided by user).
    // Mobile: use the newer responsive header/actions UX.
    if (!isNarrowScreen) {
        return (
            <Dialog
                open={open}
                onClose={onClose}
                maxWidth={false}
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 2,
                        maxHeight: '90vh',
                        // Desktop modal width: slightly narrower than MUI "md" (900px),
                        // without dropping all the way down to "sm" (600px).
                        maxWidth: 820,
                    },
                }}
            >
                {/* Header */}
                <DialogTitle
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        pb: 1,
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar sx={{ bgcolor: 'primary.main' }}>
                            <Hotel />
                        </Avatar>
                        <Box>
                            <Typography variant="h5" fontWeight="bold">
                                ห้อง {room.number}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                ชั้น {room.floor} • {room.roomType?.name || 'ไม่ทราบประเภท'}
                            </Typography>
                        </Box>
                        {room?.currentGuest && (
                            <Chip
                                label={
                                    room?.currentGuest?.billingType === 'temporary'
                                        ? 'ชั่วคราว'
                                        : room?.currentGuest?.billingType === 'daily'
                                            ? 'ค้างคืน'
                                            : 'ไม่ทราบประเภท'
                                }
                                size="small"
                                sx={{
                                    bgcolor: (theme) =>
                                        alpha(
                                            theme.palette.primary.main,
                                            theme.palette.mode === 'dark' ? 0.18 : 0.10,
                                        ),
                                    color: 'primary.main',
                                    fontWeight: 600,
                                    height: 24,
                                    '& .MuiChip-label': { px: 1 },
                                }}
                            />
                        )}
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {room.isReady && (
                            <Chip
                                icon={<AcUnit sx={{ fontSize: '1rem', color: 'info.main' }} />}
                                label="วอร์มแอร์"
                                variant="filled"
                                sx={{
                                    bgcolor: (theme) =>
                                        alpha(
                                            theme.palette.info.main,
                                            theme.palette.mode === 'dark' ? 0.22 : 0.12,
                                        ),
                                    color: 'info.main',
                                    fontWeight: 600,
                                    border: '1px solid',
                                    borderColor: (theme) =>
                                        alpha(
                                            theme.palette.info.main,
                                            theme.palette.mode === 'dark' ? 0.45 : 0.28,
                                        ),
                                    px: 1,
                                    py: 0.4,
                                    borderRadius: 1.5,
                                }}
                            />
                        )}
                        <Chip
                            label={statusText}
                            variant="filled"
                            sx={{
                                bgcolor: statusColor,
                                color: '#fff',
                                fontWeight: 700,
                                px: 1.2,
                                py: 0.4,
                                borderRadius: 1.5,
                            }}
                        />
                    </Box>
                </DialogTitle>

                {/* Content */}
                <DialogContent sx={{ px: 3 }}>
                    <Grid container spacing={3}>
                        {/* Room Info Card */}
                        <Grid size={{ xs: 12, md: 6 }}>
                            <Card
                                elevation={0}
                                sx={{
                                    height: 'fit-content',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    borderRadius: 1.5,
                                }}
                            >
                                <CardContent>
                                    <Typography
                                        variant="h6"
                                        gutterBottom
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1,
                                        }}
                                    >
                                        <Hotel color="primary" />
                                        ข้อมูลห้องพัก
                                    </Typography>
                                    <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                                        {isEditMode ? (
                                            <>
                                                <TextField
                                                    label="หมายเลขห้อง"
                                                    value={editFormData.number}
                                                    onChange={(e) =>
                                                        setEditFormData({ ...editFormData, number: e.target.value })
                                                    }
                                                    fullWidth
                                                    size="small"
                                                />
                                                <TextField
                                                    label="ชั้น"
                                                    type="number"
                                                    value={editFormData.floor}
                                                    onChange={(e) =>
                                                        setEditFormData({
                                                            ...editFormData,
                                                            floor: parseInt(e.target.value) || 0,
                                                        })
                                                    }
                                                    fullWidth
                                                    size="small"
                                                />
                                                <FormControl fullWidth size="small">
                                                    <InputLabel>ประเภทห้อง</InputLabel>
                                                    <Select
                                                        value={editFormData.roomTypeId}
                                                        label="ประเภทห้อง"
                                                        onChange={(e) =>
                                                            setEditFormData({
                                                                ...editFormData,
                                                                roomTypeId: e.target.value,
                                                            })
                                                        }
                                                    >
                                                        <MenuItem value={room.roomTypeId}>
                                                            {room.roomType?.name || 'ไม่ทราบ'}
                                                        </MenuItem>
                                                    </Select>
                                                </FormControl>
                                            </>
                                        ) : (
                                            <>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography color="text.secondary">หมายเลขห้อง:</Typography>
                                                    <Typography fontWeight="600">{room.number}</Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography color="text.secondary">ชั้น:</Typography>
                                                    <Typography fontWeight="600">{room.floor}</Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography color="text.secondary">ประเภทห้อง:</Typography>
                                                    <Typography fontWeight="600">
                                                        {room.roomType?.name || 'ไม่ทราบ'}
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography
                                                        component={'div'}
                                                        color="text.secondary"
                                                        sx={{ display: 'flex', alignItems: 'center' }}
                                                    >
                                                        ราคาต่อคืน:
                                                        {isPromotionNightlyPrice && (
                                                            <Box
                                                                sx={{
                                                                    ml: 1,
                                                                    px: 1,
                                                                    py: 0.25,
                                                                    bgcolor: 'error.main',
                                                                    color: 'white',
                                                                    borderRadius: 0.5,
                                                                    fontSize: '0.7rem',
                                                                    fontWeight: 'bold',
                                                                }}
                                                            >
                                                                PROMOTION
                                                            </Box>
                                                        )}
                                                    </Typography>

                                                    <Typography fontWeight="600" color="primary">
                                                        ฿{nightlyPrice.toLocaleString()}
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography
                                                        color="text.secondary"
                                                        sx={{ display: 'flex', alignItems: 'center' }}
                                                    >
                                                        ราคาชั่วคราว:
                                                        {isPromotionTempPrice && (
                                                            <Box
                                                                sx={{
                                                                    ml: 1,
                                                                    px: 1,
                                                                    py: 0.25,
                                                                    bgcolor: 'error.main',
                                                                    color: 'white',
                                                                    borderRadius: 0.5,
                                                                    fontSize: '0.7rem',
                                                                    fontWeight: 'bold',
                                                                }}
                                                            >
                                                                PROMOTION
                                                            </Box>
                                                        )}
                                                    </Typography>
                                                    <Typography fontWeight="600" color="primary">
                                                        ฿{tempPrice.toLocaleString()}
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography
                                                        color="text.secondary"
                                                        sx={{ display: 'flex', alignItems: 'center' }}
                                                    >
                                                        ราคาต่อชั่วโมง:
                                                        {isPromotionHourlyPrice && (
                                                            <Box
                                                                sx={{
                                                                    ml: 1,
                                                                    px: 1,
                                                                    py: 0.25,
                                                                    bgcolor: 'error.main',
                                                                    color: 'white',
                                                                    borderRadius: 0.5,
                                                                    fontSize: '0.7rem',
                                                                    fontWeight: 'bold',
                                                                }}
                                                            >
                                                                PROMOTION
                                                            </Box>
                                                        )}
                                                    </Typography>
                                                    <Typography fontWeight="600" color="primary">
                                                        ฿{hourlyPrice.toLocaleString()}
                                                    </Typography>
                                                </Box>
                                            </>
                                        )}
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>

                        {/* Guest Info Card */}
                        <Grid size={{ xs: 12, md: 6 }}>
                            {room.currentGuest ? (
                                <Card
                                    elevation={0}
                                    sx={{
                                        height: 'fit-content',
                                        border: '1px solid',
                                        borderColor: 'divider',
                                    borderRadius: 1.5,
                                    }}
                                >
                                    <CardContent>
                                        <Typography
                                            variant="h6"
                                            gutterBottom
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 1,
                                            }}
                                        >
                                            <Person color="primary" />
                                            ข้อมูลแขก
                                        </Typography>
                                        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">ชื่อ:</Typography>
                                                <Typography fontWeight="600">{room.currentGuest.name || 'ไม่ระบุ'}</Typography>
                                            </Box>
                                            {room.currentGuest.email && (
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography color="text.secondary">อีเมล:</Typography>
                                                    <Typography
                                                        fontWeight="600"
                                                        sx={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: 0.5,
                                                        }}
                                                    >
                                                        <Email fontSize="small" />
                                                        {room.currentGuest.email}
                                                    </Typography>
                                                </Box>
                                            )}
                                            {room.currentGuest.phone && (
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography color="text.secondary">โทรศัพท์:</Typography>
                                                    <Typography
                                                        fontWeight="600"
                                                        sx={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: 0.5,
                                                        }}
                                                    >
                                                        <Phone fontSize="small" />
                                                        {room.currentGuest.phone}
                                                    </Typography>
                                                </Box>
                                            )}
                                            {room.currentGuest.checkinTime && (
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography color="text.secondary">เช็คอิน:</Typography>
                                                    <Typography
                                                        fontWeight="600"
                                                        sx={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: 0.5,
                                                        }}
                                                    >
                                                        <CalendarToday fontSize="small" />
                                                        {formatDate(room.currentGuest.checkinTime)}
                                                    </Typography>
                                                </Box>
                                            )}
                                            {room.currentGuest.checkoutTime && room.currentGuest.billingType === BillingType.DAILY && (
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography color="text.secondary">เช็คเอาต์:</Typography>
                                                    <Typography
                                                        fontWeight="600"
                                                        sx={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: 0.5,
                                                        }}
                                                    >
                                                        <CalendarToday fontSize="small" />
                                                        {formatDate(room.currentGuest.checkoutTime)}
                                                    </Typography>
                                                </Box>
                                            )}
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">ป้ายทะเบียน:</Typography>
                                                <Typography
                                                    fontWeight="600"
                                                    sx={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 0.5,
                                                    }}
                                                >
                                                    <DirectionsCar fontSize="small" />
                                                    {'licensePlate' in room ? (room.licensePlate as string) : 'ไม่ระบุ'}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </CardContent>
                                </Card>
                            ) : room.currentReservation ? (
                                <Card
                                    elevation={0}
                                    sx={{
                                        height: 'fit-content',
                                        border: '1px solid',
                                        borderColor: 'divider',
                                    borderRadius: 1.5,
                                    }}
                                >
                                    <CardContent>
                                        <Typography
                                            variant="h6"
                                            gutterBottom
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 1,
                                            }}
                                        >
                                            <Person color="primary" />
                                            ข้อมูลแขก (จากการจอง)
                                        </Typography>
                                        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">ชื่อ:</Typography>
                                                <Typography fontWeight="600">
                                                    {room.currentReservation.guestName || 'ไม่ระบุ'}
                                                </Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">โทรศัพท์:</Typography>
                                                <Typography
                                                    fontWeight="600"
                                                    sx={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 0.5,
                                                    }}
                                                >
                                                    <Phone fontSize="small" />
                                                    {room.currentReservation.guestPhone || 'ไม่ระบุ'}
                                                </Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">ป้ายทะเบียน:</Typography>
                                                <Typography
                                                    fontWeight="600"
                                                    sx={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 0.5,
                                                    }}
                                                >
                                                    <DirectionsCar fontSize="small" />
                                                    {room.currentReservation.licensePlate || 'ไม่ระบุ'}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </CardContent>
                                </Card>
                            ) : (
                                <Card
                                    elevation={0}
                                    sx={{
                                        height: 'fit-content',
                                        bgcolor: 'action.hover',
                                        border: '1px solid',
                                        borderColor: 'divider',
                                    borderRadius: 1.5,
                                    }}
                                >
                                    <CardContent sx={{ textAlign: 'center', py: 4 }}>
                                        <Person sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                                        <Typography variant="h6" color="text.secondary">
                                            ไม่มีแขกในห้อง
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            ห้องนี้ปัจจุบันว่าง
                                        </Typography>
                                    </CardContent>
                                </Card>
                            )}
                        </Grid>

                        {/* Extra Charges for Occupied Rooms */}
                        {room.status === 'occupied' && room.currentGuest && (
                            <Grid size={{ xs: 12 }}>
                                <ExtraChargesList roomId={room.id} roomNumber={room.number} />
                            </Grid>
                        )}
                    </Grid>
                </DialogContent>

                {/* Actions */}
                <DialogActions sx={{ px: 3, pb: 3 }}>
                    {isEditMode ? (
                        <>
                            <Button onClick={handleCancelEdit} variant="outlined" startIcon={<Cancel />}>
                                ยกเลิก
                            </Button>
                            <Button
                                onClick={handleSaveEdit}
                                variant="contained"
                                color="primary"
                                startIcon={<Save />}
                                disabled={isSaving}
                            >
                                {isSaving ? 'กำลังบันทึก...' : 'บันทึก'}
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button onClick={onClose} variant="outlined">
                                ปิด
                            </Button>
                            {primaryActions.map((action) => (
                                <Button
                                    key={action.id}
                                    variant="contained"
                                    startIcon={getIconComponent(action.icon)}
                                    onClick={() => handleActionClick(action)}
                                    sx={{
                                        fontWeight: 600,
                                        color: '#fff',
                                        // Match the room status chip color (e.g. "มีแขก") in all modes.
                                        bgcolor: statusColor,
                                        '&:hover': {
                                            bgcolor: (theme) =>
                                                alpha(statusColor, theme.palette.mode === 'dark' ? 0.85 : 0.92),
                                        },
                                    }}
                                >
                                    {action.label}
                                </Button>
                            ))}

                            {/* Quick actions menu (keep even when primary actions exist) */}
                            {availableActions.length > 0 && (
                                <>
                                    <IconButton onClick={handleOpenMenu} color="primary">
                                        <MoreVertIcon />
                                    </IconButton>
                                    <Menu
                                        anchorEl={anchorEl}
                                        open={Boolean(anchorEl)}
                                        onClose={handleCloseMenu}
                                        PaperProps={{
                                            sx: {
                                                mt: 1,
                                                minWidth: 180,
                                                borderRadius: 2,
                                                boxShadow: (theme) =>
                                                    theme.palette.mode === 'dark'
                                                        ? '0 6px 18px rgba(0, 0, 0, 0.4)'
                                                        : '0 6px 18px rgba(15, 23, 42, 0.08)',
                                                border: '1px solid',
                                                borderColor: 'divider',
                                                bgcolor: 'background.paper',
                                                '& .MuiMenuItem-root': {
                                                    fontSize: '0.875rem',
                                                    py: 1.5,
                                                    px: 2,
                                                    borderRadius: 1,
                                                    mx: 0.5,
                                                    my: 0.25,
                                                    '&:hover': {
                                                        bgcolor: 'action.hover',
                                                    },
                                                },
                                            },
                                        }}
                                        anchorOrigin={{
                                            vertical: 'bottom',
                                            horizontal: 'right',
                                        }}
                                        transformOrigin={{
                                            vertical: 'top',
                                            horizontal: 'right',
                                        }}
                                    >
                                        {availableActions.map((action) => (
                                            <MenuItem
                                                key={action.id}
                                                onClick={() => handleActionClick(action)}
                                                sx={{
                                                    color: (theme) => resolveActionColor(theme, action.color),
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 1.5,
                                                }}
                                            >
                                                {getIconComponent(action.icon)}
                                                {action.label}
                                            </MenuItem>
                                        ))}
                                    </Menu>
                                </>
                            )}
                        </>
                    )}
                </DialogActions>
            </Dialog>
        );
    }

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="lg"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 2,
                    maxHeight: { xs: 'calc(100dvh - 24px)', sm: '90vh' },
                    m: { xs: 1.5, sm: 'auto' },
                    width: { xs: 'calc(100% - 24px)', sm: 'auto' },
                    maxWidth: { xs: 'calc(100% - 24px)', sm: undefined },
                },
            }}
        >
            {/* Header */}
            <DialogTitle sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', sm: 'center' },
                gap: { xs: 1.5, sm: 0 },
                pb: 1,
                px: { xs: 2, sm: 3 },
                pt: { xs: 2, sm: 2 },
            }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, flexWrap: 'wrap', minWidth: 0 }}>
                    <Avatar
                        sx={{
                            bgcolor: 'primary.main',
                            ...(isNarrowScreen ? { width: 40, height: 40 } : {}),
                        }}
                    >
                        <Hotel sx={{ fontSize: { xs: 22, sm: '1.5rem' } }} />
                    </Avatar>
                    <Box sx={{ flex: '1 1 auto', minWidth: 0 }}>
                        <Typography variant="h5" fontWeight="bold" sx={{ fontSize: { xs: '1.15rem' } }}>
                            ห้อง {room.number}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                            ชั้น {room.floor} • {room.roomType?.name || 'ไม่ทราบประเภท'}
                        </Typography>
                    </Box>
                    {room?.currentGuest &&
                        <Chip
                            label={room?.currentGuest?.billingType === 'temporary' ? 'ชั่วคราว' : (room?.currentGuest?.billingType === 'daily' ? 'ค้างคืน' : 'ไม่ทราบประเภท')}
                            size="small"
                            sx={{
                                bgcolor: (theme) => alpha(
                                    theme.palette.primary.main,
                                    theme.palette.mode === 'dark' ? 0.18 : 0.10
                                ),
                                color: 'primary.main',
                                fontWeight: 600,
                                height: 24,
                                '& .MuiChip-label': { px: 1 }
                            }}
                        />
                    }
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', justifyContent: { xs: 'flex-start', sm: 'flex-end' }, flexShrink: 0 }}>
                    {room.isReady && (
                        <Chip
                            icon={<AcUnit sx={{ fontSize: '1rem', color: 'info.main' }} />}
                            label="วอร์มแอร์"
                            variant="filled"
                            sx={{
                                bgcolor: (theme) => alpha(
                                    theme.palette.info.main,
                                    theme.palette.mode === 'dark' ? 0.22 : 0.12
                                ),
                                color: 'info.main',
                                fontWeight: 600,
                                border: '1px solid',
                                borderColor: (theme) => alpha(theme.palette.info.main, theme.palette.mode === 'dark' ? 0.45 : 0.28),
                                px: 1,
                                py: 0.4,
                                borderRadius: 1.5
                            }}
                        />
                    )}
                    <Chip
                        label={statusText}
                        variant="filled"
                        sx={{
                            bgcolor: statusColor,
                            color: '#fff',
                            fontWeight: 700,
                            px: 1.2,
                            py: 0.4,
                            borderRadius: 1.5
                        }}
                    />
                </Box>
            </DialogTitle>

            {/* Content */}
            <DialogContent
                sx={{
                    px: { xs: 2, sm: 3 },
                    py: { xs: 1, sm: 2 },
                }}
            >
                <Grid container spacing={{ xs: 2, sm: 3 }}>
                    {/* Room Info Card */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Card
                            elevation={0}
                            sx={{
                                height: 'fit-content',
                                border: '1px solid',
                                borderColor: 'divider',
                                borderRadius: 1.5
                            }}
                        >
                            <CardContent sx={{ p: { xs: 2, sm: 2 } }}>
                                <Typography variant="h6" gutterBottom sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 1
                                }}>
                                    <Hotel color="primary" />
                                    ข้อมูลห้องพัก
                                </Typography>
                                <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: { xs: 1.25, sm: 1 } }}>
                                    {isEditMode ? (
                                        <>
                                            <TextField
                                                label="หมายเลขห้อง"
                                                value={editFormData.number}
                                                onChange={(e) => setEditFormData({ ...editFormData, number: e.target.value })}
                                                fullWidth
                                                size="small"
                                            />
                                            <TextField
                                                label="ชั้น"
                                                type="number"
                                                value={editFormData.floor}
                                                onChange={(e) => setEditFormData({ ...editFormData, floor: parseInt(e.target.value) || 0 })}
                                                fullWidth
                                                size="small"
                                            />
                                            <FormControl fullWidth size="small">
                                                <InputLabel>ประเภทห้อง</InputLabel>
                                                <Select
                                                    value={editFormData.roomTypeId}
                                                    label="ประเภทห้อง"
                                                    onChange={(e) => setEditFormData({ ...editFormData, roomTypeId: e.target.value })}
                                                >
                                                    <MenuItem value={room.roomTypeId}>{room.roomType?.name || 'ไม่ทราบ'}</MenuItem>
                                                </Select>
                                            </FormControl>
                                        </>
                                    ) : (
                                        <>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">หมายเลขห้อง:</Typography>
                                                <Typography fontWeight="600">{room.number}</Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">ชั้น:</Typography>
                                                <Typography fontWeight="600">{room.floor}</Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">ประเภทห้อง:</Typography>
                                                <Typography fontWeight="600">{room.roomType?.name || 'ไม่ทราบ'}</Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography component={'div'} color="text.secondary" sx={{ display: 'flex', alignItems: 'center' }}>ราคาต่อคืน:
                                                    {isPromotionNightlyPrice && <Box sx={{ ml: 1, px: 1, py: 0.25, bgcolor: 'error.main', color: 'white', borderRadius: 0.5, fontSize: '0.7rem', fontWeight: 'bold' }}>
                                                        PROMOTION
                                                    </Box>}

                                                </Typography>

                                                <Typography fontWeight="600" color="primary">
                                                    ฿{nightlyPrice.toLocaleString()}
                                                </Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary" sx={{ display: 'flex', alignItems: 'center' }}>ราคาชั่วคราว:
                                                    {isPromotionTempPrice && <Box sx={{ ml: 1, px: 1, py: 0.25, bgcolor: 'error.main', color: 'white', borderRadius: 0.5, fontSize: '0.7rem', fontWeight: 'bold' }}>
                                                        PROMOTION
                                                    </Box>}
                                                </Typography>
                                                <Typography fontWeight="600" color="primary">
                                                    ฿{tempPrice.toLocaleString()}
                                                </Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary" sx={{ display: 'flex', alignItems: 'center' }}>ราคาต่อชั่วโมง:
                                                    {isPromotionHourlyPrice && <Box sx={{ ml: 1, px: 1, py: 0.25, bgcolor: 'error.main', color: 'white', borderRadius: 0.5, fontSize: '0.7rem', fontWeight: 'bold' }}>
                                                        PROMOTION
                                                    </Box>}
                                                </Typography>
                                                <Typography fontWeight="600" color="primary">
                                                    ฿{hourlyPrice.toLocaleString()}
                                                </Typography>
                                            </Box>
                                            {/* <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">ความสะอาด:</Typography>
                                                <Typography fontWeight="600" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                    <CleaningServices fontSize="small" color="action" />
                                                    {room.cleanStatus === 'clean' && 'สะอาด'}
                                                    {room.cleanStatus === 'dirty' && 'รอทำความสะอาด'}
                                                    {room.cleanStatus === 'cleaning' && 'กำลังทำความสะอาด'}
                                                    {room.cleanStatus === 'inspected' && 'ตรวจสอบแล้ว'}
                                                </Typography>
                                            </Box> */}
                                        </>
                                    )}
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* Guest Info Card */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        {room.currentGuest ? (
                            <Card
                                elevation={0}
                                sx={{
                                    height: 'fit-content',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    borderRadius: 1.5
                                }}
                            >
                                <CardContent sx={{ p: { xs: 2, sm: 2 } }}>
                                    <Typography variant="h6" gutterBottom sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 1
                                    }}>
                                        <Person color="primary" />
                                        ข้อมูลแขก
                                    </Typography>
                                    <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: { xs: 1.25, sm: 1 } }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <Typography color="text.secondary">ชื่อ:</Typography>
                                            <Typography fontWeight="600">
                                                {room.currentGuest.name || 'ไม่ระบุ'}
                                            </Typography>
                                        </Box>
                                        {room.currentGuest.email && (
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">อีเมล:</Typography>
                                                <Typography fontWeight="600" sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 0.5
                                                }}>
                                                    <Email fontSize="small" />
                                                    {room.currentGuest.email}
                                                </Typography>
                                            </Box>
                                        )}
                                        {room.currentGuest.phone && (
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">โทรศัพท์:</Typography>
                                                <Typography fontWeight="600" sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 0.5
                                                }}>
                                                    <Phone fontSize="small" />
                                                    {room.currentGuest.phone}
                                                </Typography>
                                            </Box>
                                        )}
                                        {room.currentGuest.checkinTime && (
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">เช็คอิน:</Typography>
                                                <Typography fontWeight="600" sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 0.5
                                                }}>
                                                    <CalendarToday fontSize="small" />
                                                    {formatDate(room.currentGuest.checkinTime)}
                                                </Typography>
                                            </Box>
                                        )}
                                        {(room.currentGuest.checkoutTime && room.currentGuest.billingType === BillingType.DAILY) && (
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography color="text.secondary">เช็คเอาต์:</Typography>
                                                <Typography fontWeight="600" sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 0.5
                                                }}>
                                                    <CalendarToday fontSize="small" />
                                                    {formatDate(room.currentGuest.checkoutTime)}
                                                </Typography>
                                            </Box>
                                        )}
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <Typography color="text.secondary">ป้ายทะเบียน:</Typography>
                                            <Typography fontWeight="600" sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.5
                                            }}>
                                                <DirectionsCar fontSize="small" />
                                                {'licensePlate' in room ? (room.licensePlate as string) : 'ไม่ระบุ'}
                                            </Typography>
                                        </Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        ) : room.currentReservation ? (
                            <Card
                                elevation={0}
                                sx={{
                                    height: 'fit-content',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    borderRadius: 1.5
                                }}
                            >
                                <CardContent sx={{ p: { xs: 2, sm: 2 } }}>
                                    <Typography variant="h6" gutterBottom sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 1
                                    }}>
                                        <Person color="primary" />
                                        ข้อมูลแขก (จากการจอง)
                                    </Typography>
                                    <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: { xs: 1.25, sm: 1 } }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <Typography color="text.secondary">ชื่อ:</Typography>
                                            <Typography fontWeight="600">
                                                {room.currentReservation.guestName || 'ไม่ระบุ'}
                                            </Typography>
                                        </Box>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <Typography color="text.secondary">โทรศัพท์:</Typography>
                                            <Typography fontWeight="600" sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.5
                                            }}>
                                                <Phone fontSize="small" />
                                                {room.currentReservation.guestPhone || 'ไม่ระบุ'}
                                            </Typography>
                                        </Box>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <Typography color="text.secondary">ป้ายทะเบียน:</Typography>
                                            <Typography fontWeight="600" sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.5
                                            }}>
                                                <DirectionsCar fontSize="small" />
                                                {room.currentReservation.licensePlate || 'ไม่ระบุ'}
                                            </Typography>
                                        </Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card
                                elevation={0}
                                sx={{
                                    height: 'fit-content',
                                    bgcolor: 'action.hover',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    borderRadius: 2
                                }}
                            >
                                <CardContent sx={{ textAlign: 'center', py: { xs: 3, sm: 4 }, px: { xs: 2, sm: 2 } }}>
                                    <Person sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                                    <Typography variant="h6" color="text.secondary">
                                        ไม่มีแขกในห้อง
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        ห้องนี้ปัจจุบันว่าง
                                    </Typography>
                                </CardContent>
                            </Card>
                        )}
                    </Grid>



                    {/* Extra Charges for Occupied Rooms */}
                    {room.status === 'occupied' && room.currentGuest && (
                        <Grid size={{ xs: 12 }}>
                            <ExtraChargesList
                                roomId={room.id}
                                roomNumber={room.number}
                            />
                        </Grid>
                    )}
                </Grid>
            </DialogContent>

            {/* Actions: มือถือ = คอลัมน์ + safe-area; เดสก์ท็อป = แถวเดียว px/pb เดิม */}
            <DialogActions
                sx={
                    isNarrowScreen
                        ? {
                            px: 2,
                            pb: 'max(16px, env(safe-area-inset-bottom))',
                            pt: 1,
                            gap: 1,
                            flexDirection: 'column',
                            flexWrap: 'wrap',
                            justifyContent: 'flex-end',
                            alignItems: 'stretch',
                        }
                        : {
                            px: 3,
                            pb: 3,
                        }
                }
            >
                {isEditMode ? (
                    isNarrowScreen ? (
                        <Stack spacing={1} sx={{ width: '100%' }}>
                            <Button onClick={handleCancelEdit} variant="outlined" startIcon={<Cancel />} fullWidth sx={{ minHeight: 44 }}>
                                ยกเลิก
                            </Button>
                            <Button
                                onClick={handleSaveEdit}
                                variant="contained"
                                color="primary"
                                startIcon={<Save />}
                                disabled={isSaving}
                                fullWidth
                                sx={{ minHeight: 44 }}
                            >
                                {isSaving ? 'กำลังบันทึก...' : 'บันทึก'}
                            </Button>
                        </Stack>
                    ) : (
                        <>
                            <Button onClick={handleCancelEdit} variant="outlined" startIcon={<Cancel />}>
                                ยกเลิก
                            </Button>
                            <Button
                                onClick={handleSaveEdit}
                                variant="contained"
                                color="primary"
                                startIcon={<Save />}
                                disabled={isSaving}
                            >
                                {isSaving ? 'กำลังบันทึก...' : 'บันทึก'}
                            </Button>
                        </>
                    )
                ) : (
                    <>
                        {otherActions.length > 0 && (
                            <Menu
                                anchorEl={anchorEl}
                                open={Boolean(anchorEl)}
                                onClose={handleCloseMenu}
                                PaperProps={{
                                    sx: {
                                        mt: 1,
                                        minWidth: 180,
                                        borderRadius: 2,
                                        boxShadow: (theme) => theme.palette.mode === 'dark'
                                            ? '0 6px 18px rgba(0, 0, 0, 0.4)'
                                            : '0 6px 18px rgba(15, 23, 42, 0.08)',
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        bgcolor: 'background.paper',
                                        '& .MuiMenuItem-root': {
                                            fontSize: '0.875rem',
                                            py: 1.5,
                                            px: 2,
                                            borderRadius: 1,
                                            mx: 0.5,
                                            my: 0.25,
                                            '&:hover': {
                                                bgcolor: 'action.hover'
                                            }
                                        }
                                    }
                                }}
                                anchorOrigin={
                                    isNarrowScreen
                                        ? { vertical: 'top', horizontal: 'right' }
                                        : { vertical: 'bottom', horizontal: 'right' }
                                }
                                transformOrigin={
                                    isNarrowScreen
                                        ? { vertical: 'bottom', horizontal: 'right' }
                                        : { vertical: 'top', horizontal: 'right' }
                                }
                            >
                                {otherActions.map((action) => (
                                    <MenuItem
                                        key={action.id}
                                        onClick={() => handleActionClick(action)}
                                        sx={{
                                            color: (theme) => resolveActionColor(theme, action.color),
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1.5,
                                        }}
                                    >
                                        {getIconComponent(action.icon)}
                                        {action.label}
                                    </MenuItem>
                                ))}
                            </Menu>
                        )}

                        {isNarrowScreen ? (
                            <Stack spacing={1.5} sx={{ width: '100%' }}>
                                {primaryActions.map((action) => (
                                    <Button
                                        key={action.id}
                                        fullWidth
                                        variant="contained"
                                        startIcon={getIconComponent(action.icon)}
                                        onClick={() => handleActionClick(action)}
                                        sx={{
                                            minHeight: 48,
                                            fontWeight: 600,
                                            fontSize: '0.95rem',
                                            color: '#fff',
                                            // Match the room status chip color (e.g. "มีแขก") in all modes.
                                            bgcolor: statusColor,
                                            '&:hover': {
                                                bgcolor: (theme) =>
                                                    alpha(statusColor, theme.palette.mode === 'dark' ? 0.85 : 0.92),
                                            },
                                        }}
                                    >
                                        {action.label}
                                    </Button>
                                ))}
                                <Stack direction="row" spacing={1} sx={{ width: '100%', alignItems: 'stretch' }}>
                                    <Button
                                        onClick={onClose}
                                        variant="outlined"
                                        sx={{ flex: 1, minHeight: 44 }}
                                    >
                                        ปิด
                                    </Button>
                                    {otherActions.length > 0 && (
                                        <Tooltip title="ตัวเลือกเพิ่มเติม">
                                            <IconButton
                                                onClick={handleOpenMenu}
                                                color="primary"
                                                aria-label="ตัวเลือกเพิ่มเติม"
                                                sx={{
                                                    width: 44,
                                                    height: 44,
                                                    flexShrink: 0,
                                                    border: '1px solid',
                                                    borderColor: 'primary.main',
                                                    borderRadius: 1,
                                                }}
                                            >
                                                <MoreVertIcon />
                                            </IconButton>
                                        </Tooltip>
                                    )}
                                </Stack>
                            </Stack>
                        ) : (
                            <>
                                <Button onClick={onClose} variant="outlined">
                                    ปิด
                                </Button>

                                {primaryActions.map((action) => (
                                    <Button
                                        key={action.id}
                                        variant="contained"
                                        startIcon={getIconComponent(action.icon)}
                                        onClick={() => handleActionClick(action)}
                                        sx={{
                                            fontWeight: 600,
                                            color: '#fff',
                                            // Match the room status chip color (e.g. "มีแขก") in all modes.
                                            bgcolor: statusColor,
                                            '&:hover': {
                                                bgcolor: (theme) =>
                                                    alpha(statusColor, theme.palette.mode === 'dark' ? 0.85 : 0.92),
                                            },
                                        }}
                                    >
                                        {action.label}
                                    </Button>
                                ))}

                                {otherActions.length > 0 && (
                                    <IconButton
                                        onClick={handleOpenMenu}
                                        color="primary"
                                        aria-label="ตัวเลือกเพิ่มเติม"
                                    >
                                        <MoreVertIcon />
                                    </IconButton>
                                )}
                            </>
                        )}
                    </>
                )}
            </DialogActions>
        </Dialog>
    );
};

export default RoomDetailModal;
