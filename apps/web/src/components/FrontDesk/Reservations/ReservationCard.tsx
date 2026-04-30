import {
    Card,
    CardContent,
    Box,
    Typography,
    Chip,
    IconButton,
    Tooltip,
    Divider,
    Stack,
} from '@mui/material';
import {
    Edit as EditIcon,
    CheckCircle as CheckIcon,
    Cancel as CancelIcon,
    PersonOff as NoShowIcon,
    MeetingRoom as CheckInIcon,
    Phone as PhoneIcon,
    DirectionsCar as CarIcon,
    Schedule as ScheduleIcon,
    ExitToApp as CheckOutIcon,
} from '@mui/icons-material';
import type { Reservation } from '@/stores';
import { ReservationStatus } from '@hms/shared';
import {
    getReservationStatusColor,
    getReservationStatusChipColor,
    getAvailableActions,
} from '@/constants/FrontDesk/reservationStatus';
import { format } from 'date-fns';

interface ReservationCardProps {
    reservation: Reservation;
    onEdit?: (reservation: Reservation) => void;
    onConfirm?: (id: string) => void;
    onCancel?: (id: string) => void;
    onMarkNoShow?: (id: string) => void;
    onCheckIn?: (id: string) => void;
}

export const ReservationCard = ({
    reservation,
    onEdit,
    onConfirm,
    onCancel,
    onMarkNoShow,
    onCheckIn,
}: ReservationCardProps) => {
    // Get status icon component based on status
    const getStatusIcon = (status: ReservationStatus) => {
        switch (status) {
            case ReservationStatus.PENDING:
                return ScheduleIcon;
            case ReservationStatus.CONFIRMED:
                return CheckIcon;
            case ReservationStatus.CHECKED_IN:
                return CheckInIcon;
            case ReservationStatus.CHECKED_OUT:
                return CheckOutIcon;
            case ReservationStatus.CANCELLED:
                return CancelIcon;
            case ReservationStatus.NO_SHOW:
                return NoShowIcon;
            default:
                return ScheduleIcon;
        }
    };

    const StatusIcon = getStatusIcon(reservation.status as ReservationStatus);
    const statusColor = getReservationStatusColor(reservation.status as ReservationStatus);
    const chipColor = getReservationStatusChipColor(reservation.status as ReservationStatus);
    const availableActions = getAvailableActions(reservation.status as ReservationStatus);

    // Calculate nights
    const arrivalDate = new Date(reservation.arrivalDate);
    const departureDate = new Date(reservation.departureDate);
    const nights = Math.ceil(
        (departureDate.getTime() - arrivalDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    return (
        <Card
            sx={{
                borderRadius: 2,
                boxShadow: 'none',
                border: '1px solid',
                borderColor: 'divider',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.2s',
                '&:hover': {
                    borderColor: statusColor,
                    boxShadow: `0 0 0 1px ${statusColor}`,
                },
            }}
        >
            <CardContent sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column' }}>
                {/* Header with Status */}
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        mb: 2,
                    }}
                >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            variant="h6"
                            fontWeight={600}
                            sx={{
                                mb: 0.5,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {reservation.guest?.name || 'N/A'}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <PhoneIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
                            <Typography variant="body2" color="text.secondary">
                                {reservation.guest?.phone || 'N/A'}
                            </Typography>
                        </Box>
                    </Box>
                    <Chip
                        icon={<StatusIcon />}
                        label={reservation.status}
                        size="small"
                        color={chipColor}
                        sx={{
                            fontWeight: 600,
                            borderRadius: 1.5,
                            ml: 1,
                        }}
                    />
                </Box>

                {/* Room Information */}
                <Box
                    sx={{
                        bgcolor: 'action.hover',
                        borderRadius: 2,
                        p: 1.5,
                        mb: 2,
                    }}
                >
                    <Typography
                        variant="h5"
                        fontWeight={700}
                        sx={{ mb: 0.5, color: 'primary.main' }}
                    >
                        Room {reservation.room?.number || 'N/A'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {reservation.room?.roomType?.name || 'N/A'}
                    </Typography>
                </Box>

                {/* Date Range */}
                <Stack spacing={1} sx={{ mb: 2 }}>
                    <Box>
                        <Typography variant="caption" color="text.disabled" sx={{ fontWeight: 600 }}>
                            Check-in
                        </Typography>
                        <Typography variant="body2" fontWeight={500}>
                            {format(arrivalDate, 'MMM dd, yyyy')}
                        </Typography>
                    </Box>
                    <Box>
                        <Typography variant="caption" color="text.disabled" sx={{ fontWeight: 600 }}>
                            Check-out
                        </Typography>
                        <Typography variant="body2" fontWeight={500}>
                            {format(departureDate, 'MMM dd, yyyy')}
                        </Typography>
                    </Box>
                    <Box>
                        <Typography variant="caption" color="text.disabled" sx={{ fontWeight: 600 }}>
                            Duration
                        </Typography>
                        <Typography variant="body2" fontWeight={500}>
                            {nights} {nights === 1 ? 'Night' : 'Nights'}
                        </Typography>
                    </Box>
                </Stack>

                {/* License Plate */}
                {reservation.licensePlate && (
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            mb: 2,
                            p: 1,
                            bgcolor: 'action.hover',
                            borderRadius: 1.5,
                        }}
                    >
                        <CarIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography variant="body2" fontWeight={500}>
                            {reservation.licensePlate}
                        </Typography>
                    </Box>
                )}

                {/* Amount */}
                <Box sx={{ mt: 'auto' }}>
                    <Divider sx={{ my: 2 }} />
                    <Box
                        sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            mb: 2,
                        }}
                    >
                        <Typography variant="body2" color="text.secondary">
                            Total Amount
                        </Typography>
                        <Typography variant="h6" fontWeight={700} color="primary">
                            ฿{reservation.totalAmount?.toLocaleString() || '0'}
                        </Typography>
                    </Box>

                    {/* Action Buttons */}
                    <Box
                        sx={{
                            display: 'flex',
                            gap: 1,
                            flexWrap: 'wrap',
                        }}
                    >
                        {availableActions.includes('edit') && onEdit && (
                            <Tooltip title="Edit">
                                <IconButton
                                    size="small"
                                    onClick={() => onEdit(reservation)}
                                    sx={{
                                        bgcolor: 'action.hover',
                                        '&:hover': { bgcolor: 'action.selected' },
                                    }}
                                >
                                    <EditIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}
                        {availableActions.includes('confirm') && onConfirm && (
                            <Tooltip title="Confirm">
                                <IconButton
                                    size="small"
                                    onClick={() => onConfirm(reservation.id)}
                                    sx={{
                                        bgcolor: 'rgba(16, 185, 129, 0.1)',
                                        color: '#10b981',
                                        '&:hover': {
                                            bgcolor: 'rgba(16, 185, 129, 0.2)',
                                        },
                                    }}
                                >
                                    <CheckIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}
                        {availableActions.includes('checkIn') && onCheckIn && (
                            <Tooltip title="Check-in">
                                <IconButton
                                    size="small"
                                    onClick={() => onCheckIn(reservation.id)}
                                    sx={{
                                        bgcolor: 'rgba(59, 130, 246, 0.1)',
                                        color: '#3b82f6',
                                        '&:hover': {
                                            bgcolor: 'rgba(59, 130, 246, 0.2)',
                                        },
                                    }}
                                >
                                    <CheckInIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}
                        {availableActions.includes('cancel') && onCancel && (
                            <Tooltip title="Cancel">
                                <IconButton
                                    size="small"
                                    onClick={() => onCancel(reservation.id)}
                                    sx={{
                                        bgcolor: 'rgba(239, 68, 68, 0.1)',
                                        color: '#ef4444',
                                        '&:hover': {
                                            bgcolor: 'rgba(239, 68, 68, 0.2)',
                                        },
                                    }}
                                >
                                    <CancelIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}
                        {availableActions.includes('markNoShow') && onMarkNoShow && (
                            <Tooltip title="Mark No-Show">
                                <IconButton
                                    size="small"
                                    onClick={() => onMarkNoShow(reservation.id)}
                                    sx={{
                                        bgcolor: 'rgba(220, 38, 38, 0.1)',
                                        color: '#dc2626',
                                        '&:hover': {
                                            bgcolor: 'rgba(220, 38, 38, 0.2)',
                                        },
                                    }}
                                >
                                    <NoShowIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}
                    </Box>
                </Box>
            </CardContent>
        </Card>
    );
};
