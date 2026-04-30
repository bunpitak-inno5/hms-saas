import { getPaymentMethodText } from '@/constants/paymentMethod';
import { observer } from 'mobx-react-lite';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Box,
    Typography,
    Grid2 as Grid,
    Divider,
    Chip,
    IconButton,
} from '@mui/material';
import {
    Close as CloseIcon,
    Person,
    Phone,
    Email,
    Badge,
    MeetingRoom,
    CalendarMonth,
    // Edit as EditIcon,
    CheckCircle,
    Cancel,
    PersonOff,
    Login,
} from '@mui/icons-material';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import type { Reservation } from '@/stores';
import { ReservationStatus } from '@hms/shared';
import {
    getReservationStatusColor,
    getReservationStatusChipColor,
    getAvailableActions,
} from '@/constants/FrontDesk/reservationStatus';

interface ReservationDetailDialogProps {
    open: boolean;
    reservation: Reservation | null;
    onClose: () => void;
    onEdit: (reservation: Reservation) => void;
    onConfirm: (id: string) => void;
    onCancel: (id: string) => void;
    onMarkNoShow: (id: string) => void;
    onCheckIn: (id: string) => void;
}

export const ReservationDetailDialog = observer(
    ({
        open,
        reservation,
        onClose,
        // onEdit,
        onConfirm,
        onCancel,
        onMarkNoShow,
        onCheckIn,
    }: ReservationDetailDialogProps) => {
        if (!reservation) return null;

        const nights = Math.ceil(
            (new Date(reservation.departureDate).getTime() -
                new Date(reservation.arrivalDate).getTime()) /
            (1000 * 60 * 60 * 24)
        );

        const isHourly = reservation.billingType === 'hourly' || reservation.billingType === 'temporary';
        const duration = isHourly
            ? reservation.hours || 0
            : nights;
        const durationLabel = isHourly ? 'ชั่วโมง' : 'คืน';

        // Helper to get price (replicated from Form)
        const getEffectivePrice = () => {
            if (!reservation.room?.roomType) return 0;
            if (isHourly) {
                const promo = reservation.room?.roomType.promotionTemporaryPrice || 0;
                return promo > 0 ? promo : (reservation.room?.roomType.temporaryPrice || 0);
            } else {
                const promo = reservation.room?.roomType.promotionBasePrice || 0;
                return promo > 0 ? promo : (reservation.room?.roomType.basePrice || 0);
            }
        };

        const masterRate = getEffectivePrice();
        const totalRoomCost = isHourly ? masterRate : masterRate * nights;

        // Calculate extra guest charges
        const guestPerRoom = reservation.room?.roomType?.guestPerRoom || 1;
        const pricePerExtraGuest = reservation.room?.roomType?.pricePerExtraGuest || 0;
        const actualGuests = reservation.numberOfGuests || 1;

        let extraGuests = 0;
        let extraGuestCharge = 0;

        if (actualGuests > guestPerRoom && pricePerExtraGuest > 0) {
            extraGuests = actualGuests - guestPerRoom;
            extraGuestCharge = extraGuests * pricePerExtraGuest;

            // For daily billing, multiply by nights
            if (!isHourly) {
                extraGuestCharge = extraGuestCharge * nights;
            }
        }

        // Total with extra guest charges
        const totalWithExtras = totalRoomCost + extraGuestCharge;

        const receivedAmount = reservation.roomPrice || 0;
        const depositAmount = reservation.depositAmount || 0;
        const outstandingAmount = totalWithExtras - receivedAmount;

        const statusColor = getReservationStatusColor(reservation.status as ReservationStatus);
        const chipColor = getReservationStatusChipColor(reservation.status as ReservationStatus);
        const availableActions = getAvailableActions(reservation.status as ReservationStatus);

        const handleActionClick = (action: string) => {
            switch (action) {
                // case 'edit':
                //     onEdit(reservation);
                //     break;
                case 'confirm':
                    onConfirm(reservation.id);
                    break;
                case 'cancel':
                    onCancel(reservation.id);
                    break;
                case 'markNoShow':
                    onMarkNoShow(reservation.id);
                    break;
                case 'checkIn':
                    onCheckIn(reservation.id);
                    break;
            }
            onClose();
        };

        const ActionButton = ({ action }: { action: string; }) => {
            const config: Record<
                string,
                {
                    label: string;
                    icon: React.ReactNode;
                    color: 'primary' | 'success' | 'error';
                }
            > = {
                // edit: {
                //     label: 'Edit',
                //     icon: <EditIcon />,
                //     color: 'primary',
                // },
                confirm: {
                    label: 'ยืนยัน',
                    icon: <CheckCircle />,
                    color: 'success',
                },
                cancel: {
                    label: 'ยกเลิก',
                    icon: <Cancel />,
                    color: 'error',
                },
                markNoShow: {
                    label: 'ไม่มาเข้าพัก',
                    icon: <PersonOff />,
                    color: 'error',
                },
                checkIn: {
                    label: 'เช็คอิน',
                    icon: <Login />,
                    color: 'primary',
                },
            };

            const btn = config[action];
            if (!btn) return null;

            return (
                <Button
                    variant="contained"
                    color={btn.color}
                    startIcon={btn.icon}
                    onClick={() => handleActionClick(action)}
                    sx={{
                        borderRadius: 2,
                        textTransform: 'none',
                        ...(action === 'confirm' ? { color: '#fff' } : null),
                    }}
                >
                    {btn.label}
                </Button>
            );
        };

        return (
            <Dialog
                open={open}
                onClose={onClose}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 2,
                        boxShadow: 'none',
                        border: 'none',
                    },
                }}
            >
                <DialogTitle
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        pb: 1,
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Typography variant="h6" fontWeight={700}>
                            {reservation.bookingNumber}
                        </Typography>
                        <Chip
                            label={isHourly ? 'ชั่วคราว' : 'ค้างคืน'}
                            size="small"
                            variant="outlined"
                            color={isHourly ? 'secondary' : 'primary'}
                            sx={{ fontWeight: 600 }}
                        />
                        <Chip
                            label={reservation.status === 'confirmed' ? 'ยืนยันแล้ว' : reservation.status === 'checked_in' ? 'เช็คอินแล้ว' : reservation.status === 'cancelled' ? 'ยกเลิกแล้ว' : reservation.status === 'no_show' ? 'ไม่มาเข้าพัก' : 'รออนุมัติ'}
                            size="small"
                            sx={{
                                bgcolor: chipColor,
                                color: statusColor,
                                fontWeight: 600,
                                border: 'none',
                            }}
                        />
                    </Box>
                    <IconButton onClick={onClose} size="small">
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>

                <DialogContent sx={{ pt: 2 }}>
                    {/* Guest Information */}
                    <Box sx={{ mb: 1 }}>
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                            ข้อมูลผู้เข้าพัก
                        </Typography>
                        <Grid container spacing={2} sx={{ mt: 0.5 }}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Person sx={{ color: 'text.secondary' }} />
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            ชื่อ
                                        </Typography>
                                        <Typography variant="body2" fontWeight={600}>
                                            {reservation.guest?.name}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Phone sx={{ color: 'text.secondary' }} />
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            เบอร์โทร
                                        </Typography>
                                        <Typography variant="body2" fontWeight={600}>
                                            {reservation.guest?.phone}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Email sx={{ color: 'text.secondary' }} />
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            อีเมล
                                        </Typography>
                                        <Typography variant="body2" fontWeight={600}>
                                            {reservation.guest?.email || '-'}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Badge sx={{ color: 'text.secondary' }} />
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            เลขบัตรประชาชน
                                        </Typography>
                                        <Typography variant="body2" fontWeight={600}>
                                            {reservation.guest?.citizenId || '-'}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Badge sx={{ color: 'text.secondary' }} />
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            จำนวนผู้เข้าพัก
                                        </Typography>
                                        <Typography variant="body2" fontWeight={600}>
                                            {reservation.numberOfGuests || '-'}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Grid>
                        </Grid>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    {/* Room Information */}
                    <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                            ข้อมูลห้องพัก
                        </Typography>
                        <Grid container spacing={2} sx={{ mt: 0.5 }}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <MeetingRoom sx={{ color: 'text.secondary' }} />
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            หมายเลขห้อง
                                        </Typography>
                                        <Typography variant="body2" fontWeight={600}>
                                            {reservation.room?.number}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <Box>
                                    <Typography variant="caption" color="text.secondary">
                                        ประเภทห้อง
                                    </Typography>
                                    <Typography variant="body2" fontWeight={600}>
                                        {reservation.room?.roomType?.name || '-'}
                                    </Typography>
                                </Box>
                            </Grid>
                        </Grid>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    {/* Stay Information */}
                    <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                            ข้อมูลการเข้าพัก
                        </Typography>
                        <Grid container spacing={2} sx={{ mt: 0.5 }}>
                            <Grid size={{ xs: 12, sm: 4 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <CalendarMonth sx={{ color: 'text.secondary' }} />
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            เช็คอิน
                                        </Typography>
                                        <Typography variant="body2" fontWeight={600}>
                                            {format(
                                                new Date(reservation.checkinTime || reservation.arrivalDate),
                                                'dd MMM yyyy',
                                                { locale: th }
                                            )}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {format(
                                                new Date(reservation.checkinTime || reservation.arrivalDate),
                                                'HH:mm'
                                            )} น.
                                        </Typography>
                                    </Box>
                                </Box>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 4 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <CalendarMonth sx={{ color: 'text.secondary' }} />
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            เช็คเอาท์
                                        </Typography>
                                        <Typography variant="body2" fontWeight={600}>
                                            {format(
                                                new Date(reservation.checkoutTime || reservation.departureDate),
                                                'dd MMM yyyy',
                                                { locale: th }
                                            )}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {format(
                                                new Date(reservation.checkoutTime || reservation.departureDate),
                                                'HH:mm'
                                            )} น.
                                        </Typography>
                                    </Box>
                                </Box>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 4 }}>
                                <Box>
                                    <Typography variant="caption" color="text.secondary">
                                        {isHourly ? 'จำนวนชั่วโมง' : 'จำนวนคืน'}
                                    </Typography>
                                    <Typography variant="body2" fontWeight={600}>
                                        {duration} {durationLabel}
                                    </Typography>
                                </Box>
                            </Grid>
                        </Grid>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    {/* Payment Information */}
                    <Box>
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                            ข้อมูลการชำระเงิน
                        </Typography>

                        <Box sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                            <Grid container spacing={1}>
                                {/* Master Rate */}
                                <Grid size={6}>
                                    <Typography variant="body2" color="text.secondary">
                                        {isHourly ? 'ราคาห้องพัก (ชั่วคราว)' : 'ราคาห้องพัก (ต่อคืน)'}
                                    </Typography>
                                </Grid>
                                <Grid size={6}>
                                    <Typography variant="body2" fontWeight={600} textAlign="right">
                                        ฿{masterRate.toLocaleString()}
                                    </Typography>
                                </Grid>

                                {/* Nights (Daily only) */}
                                {!isHourly && (
                                    <>
                                        <Grid size={6}>
                                            <Typography variant="body2" color="text.secondary">
                                                จำนวนคืน
                                            </Typography>
                                        </Grid>
                                        <Grid size={6}>
                                            <Typography variant="body2" fontWeight={600} textAlign="right">
                                                {nights} คืน
                                            </Typography>
                                        </Grid>
                                    </>
                                )}

                                <Grid size={12}><Divider sx={{ my: 0.5 }} /></Grid>

                                {/* Total Room Cost */}
                                <Grid size={6}>
                                    <Typography variant="body2" fontWeight={700}>
                                        ยอดรวมค่าห้อง
                                    </Typography>
                                </Grid>
                                <Grid size={6}>
                                    <Typography variant="body2" fontWeight={700} textAlign="right">
                                        ฿{totalRoomCost.toLocaleString()}
                                    </Typography>
                                </Grid>

                                {/* Extra Guest Charge */}
                                {extraGuestCharge > 0 && (
                                    <>
                                        <Grid size={6}>
                                            <Typography variant="body2" color="warning.main" fontWeight={600}>
                                                ค่าผู้เข้าพักเกิน ({extraGuests} คน)
                                            </Typography>
                                        </Grid>
                                        <Grid size={6}>
                                            <Typography variant="body2" color="warning.main" fontWeight={600} textAlign="right">
                                                ฿{extraGuestCharge.toLocaleString()}
                                            </Typography>
                                        </Grid>
                                    </>
                                )}

                                {/* Total with Extras */}
                                {extraGuestCharge > 0 && (
                                    <>
                                        <Grid size={6}>
                                            <Typography variant="body2" fontWeight={700}>
                                                ยอดรวมทั้งหมด
                                            </Typography>
                                        </Grid>
                                        <Grid size={6}>
                                            <Typography variant="body2" fontWeight={700} textAlign="right">
                                                ฿{totalWithExtras.toLocaleString()}
                                            </Typography>
                                        </Grid>
                                    </>
                                )}

                                <Grid size={12}><Divider sx={{ my: 0.5 }} /></Grid>

                                {/* Received */}
                                <Grid size={6}>
                                    <Typography variant="body2" color="success.main">
                                        ชำระค่าห้องแล้ว
                                    </Typography>
                                </Grid>
                                <Grid size={6}>
                                    <Typography variant="body2" color="success.main" fontWeight={600} textAlign="right">
                                        ฿{receivedAmount.toLocaleString()}
                                    </Typography>
                                </Grid>

                                {/* Outstanding */}
                                <Grid size={6}>
                                    <Typography variant="body2" color={outstandingAmount > 0 ? 'error.main' : 'text.secondary'}>
                                        ค้างชำระ
                                    </Typography>
                                </Grid>
                                <Grid size={6}>
                                    <Typography variant="body2" color={outstandingAmount > 0 ? 'error.main' : 'text.secondary'} fontWeight={600} textAlign="right">
                                        ฿{outstandingAmount.toLocaleString()}
                                    </Typography>
                                </Grid>

                                <Grid size={12}><Divider sx={{ my: 0.5 }} /></Grid>

                                {/* Deposit */}
                                <Grid size={6}>
                                    <Typography variant="body2" color="text.secondary">
                                        มัดจำ
                                    </Typography>
                                </Grid>
                                <Grid size={6}>
                                    <Typography variant="body2" fontWeight={600} textAlign="right">
                                        ฿{depositAmount.toLocaleString()}
                                    </Typography>
                                </Grid>

                                {/* Payment Method */}
                                <Grid size={6}>
                                    <Typography variant="body2" color="text.secondary">
                                        วิธีการชำระ
                                    </Typography>
                                </Grid>
                                <Grid size={6}>
                                    <Typography variant="body2" fontWeight={600} textAlign="right">
                                        {getPaymentMethodText(reservation.paymentMethod)}
                                    </Typography>
                                </Grid>
                            </Grid>
                        </Box>
                    </Box>

                    {/* Special Requests */}
                    {reservation.specialRequests && (
                        <>
                            <Divider sx={{ my: 3 }} />
                            <Box>
                                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                                    คำขอพิเศษ
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {reservation.specialRequests}
                                </Typography>
                            </Box>
                        </>
                    )}

                    {/* License Plate */}
                    {reservation.licensePlate && (
                        <>
                            <Divider sx={{ my: 3 }} />
                            <Box>
                                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                                    ทะเบียนรถ
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {reservation.licensePlate}
                                </Typography>
                            </Box>
                        </>
                    )}
                </DialogContent>

                <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
                    <Button
                        onClick={onClose}
                        sx={{ borderRadius: 2, textTransform: 'none' }}
                    >
                        ปิด
                    </Button>
                    {availableActions.map((action) => (
                        <ActionButton key={action} action={action} />
                    ))}
                </DialogActions>
            </Dialog>
        );
    }
);
