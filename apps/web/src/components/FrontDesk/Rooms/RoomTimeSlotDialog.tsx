import React from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Box,
    Typography,
    Chip,
    Divider,
    alpha,
} from '@mui/material';
import {
    Schedule as ScheduleIcon,
    Person as PersonIcon,
    EventAvailable as EventAvailableIcon,
    EventBusy as EventBusyIcon,
} from '@mui/icons-material';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import type { RoomCalendarData, TimeSlot } from '@/constants/FrontDesk/roomCalendar';

interface RoomTimeSlotDialogProps {
    open: boolean;
    room: RoomCalendarData | null;
    onClose: () => void;
}

/**
 * Room Time Slot Dialog
 * แสดงรายละเอียดช่วงเวลาทั้งหมดของห้องในวันที่เลือก
 */
const RoomTimeSlotDialog: React.FC<RoomTimeSlotDialogProps> = ({ open, room, onClose }) => {
    if (!room) return null;

    const getSlotColor = (slot: TimeSlot) => {
        switch (slot.type) {
            case 'available':
                return '#10b981'; // green
            case 'reservation':
                return '#3b82f6'; // blue
            case 'checkin':
                return '#ef4444'; // red
        }
    };

    const getSlotText = (slot: TimeSlot) => {
        switch (slot.type) {
            case 'available':
                return 'ว่าง';
            case 'reservation':
                return 'จอง';
            case 'checkin':
                return 'มีแขก';
        }
    };

    const getSlotIcon = (slot: TimeSlot) => {
        switch (slot.type) {
            case 'available':
                return <EventAvailableIcon fontSize="small" />;
            case 'reservation':
            case 'checkin':
                return <EventBusyIcon fontSize="small" />;
        }
    };

    const formatTime = (date: Date | string) => {
        const dateObj = date instanceof Date ? date : new Date(date);
        return format(dateObj, 'HH:mm', { locale: th });
    };

    const formatDuration = (start: Date | string, end: Date | string) => {
        const startDate = start instanceof Date ? start : new Date(start);
        const endDate = end instanceof Date ? end : new Date(end);

        const diffMinutes = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60));
        const hours = Math.floor(diffMinutes / 60);
        const minutes = diffMinutes % 60;

        if (hours === 0) {
            return `${minutes} นาที`;
        } else if (minutes === 0) {
            return `${hours} ชั่วโมง`;
        } else {
            return `${hours} ชม. ${minutes} นาที`;
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 2,
                },
            }}
        >
            <DialogTitle>
                <Box>
                    <Typography variant="h6" fontWeight={600}>
                        รายละเอียดห้อง {room.roomNumber}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {format(room.date, 'dd MMMM yyyy', { locale: th })} • ชั้น {room.floor} • {room.roomTypeName}
                    </Typography>
                </Box>
            </DialogTitle>

            <DialogContent dividers>
                {/* สรุปการใช้งาน */}
                <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                        สรุปการใช้งาน
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        <Chip
                            icon={<ScheduleIcon />}
                            label={`การใช้งาน ${room.occupancyPercentage}%`}
                            size="small"
                            sx={{ fontWeight: 600 }}
                        />
                        <Chip
                            label={`ใช้ ${room.totalOccupiedHours.toFixed(1)} ชม.`}
                            size="small"
                            variant="outlined"
                        />
                        <Chip
                            label={`ว่าง ${room.availableHours.toFixed(1)} ชม.`}
                            size="small"
                            variant="outlined"
                            sx={{ color: '#10b981', borderColor: '#10b981' }}
                        />
                    </Box>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Timeline ช่วงเวลา */}
                <Box>
                    <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                        ช่วงเวลาทั้งหมด ({room.timeSlots.length} ช่วง)
                    </Typography>

                    <Box sx={{ mt: 2 }}>
                        {room.timeSlots.map((slot, index) => {
                            const slotColor = getSlotColor(slot);
                            const slotText = getSlotText(slot);

                            return (
                                <Box
                                    key={slot.id}
                                    sx={{
                                        position: 'relative',
                                        pl: 3,
                                        pb: index < room.timeSlots.length - 1 ? 2.5 : 0,
                                        '&:before': index < room.timeSlots.length - 1 ? {
                                            content: '""',
                                            position: 'absolute',
                                            left: '11px',
                                            top: '24px',
                                            bottom: 0,
                                            width: '2px',
                                            bgcolor: 'divider',
                                        } : undefined,
                                    }}
                                >
                                    {/* Timeline dot */}
                                    <Box
                                        sx={{
                                            position: 'absolute',
                                            left: 0,
                                            top: '4px',
                                            width: 24,
                                            height: 24,
                                            borderRadius: '50%',
                                            bgcolor: (theme) =>
                                                theme.palette.mode === 'dark'
                                                    ? alpha(slotColor, 0.2)
                                                    : alpha(slotColor, 0.1),
                                            border: `2px solid ${slotColor}`,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: slotColor,
                                        }}
                                    >
                                        {getSlotIcon(slot)}
                                    </Box>

                                    {/* Slot content */}
                                    <Box
                                        sx={{
                                            p: 1.5,
                                            bgcolor: (theme) =>
                                                theme.palette.mode === 'dark'
                                                    ? alpha(slotColor, 0.1)
                                                    : alpha(slotColor, 0.05),
                                            borderRadius: 1.5,
                                            border: `1px solid ${alpha(slotColor, 0.2)}`,
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'flex-start',
                                                mb: 0.5,
                                            }}
                                        >
                                            <Chip
                                                label={slotText}
                                                size="small"
                                                sx={{
                                                    bgcolor: slotColor,
                                                    color: 'white',
                                                    fontWeight: 600,
                                                    height: 24,
                                                }}
                                            />
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                                sx={{ mt: 0.5 }}
                                            >
                                                {formatDuration(slot.startTime, slot.endTime)}
                                            </Typography>
                                        </Box>

                                        <Typography variant="body2" fontWeight={600}>
                                            {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                                        </Typography>

                                        {/* ข้อมูลการจอง/แขก */}
                                        {slot.type !== 'available' && (
                                            <Box sx={{ mt: 1, pt: 1, borderTop: `1px solid ${alpha(slotColor, 0.15)}` }}>
                                                {slot.guestName && (
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                                        <PersonIcon fontSize="small" sx={{ color: slotColor }} />
                                                        <Typography variant="body2">
                                                            {slot.guestName}
                                                        </Typography>
                                                    </Box>
                                                )}
                                                {slot.bookingNumber && (
                                                    <Typography variant="caption" color="text.secondary" display="block">
                                                        หมายเลขจอง: {slot.bookingNumber}
                                                    </Typography>
                                                )}
                                                {slot.billingType && (
                                                    <Typography variant="caption" color="text.secondary" display="block">
                                                        ประเภท: {slot.billingType === 'daily' ? 'ค้างคืน' : 'ชั่วคราว'}
                                                    </Typography>
                                                )}
                                                {/* แจ้งเตือนถ้ายังไม่รู้เวลาออก */}
                                                {slot.isUnknownCheckout && (
                                                    <Box
                                                        sx={{
                                                            mt: 1,
                                                            p: 0.75,
                                                            bgcolor: (theme) =>
                                                                theme.palette.mode === 'dark'
                                                                    ? 'rgba(251, 146, 60, 0.1)'
                                                                    : 'rgba(251, 146, 60, 0.05)',
                                                            borderRadius: 1,
                                                            border: '1px solid rgba(251, 146, 60, 0.3)',
                                                        }}
                                                    >
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                color: 'warning.main',
                                                                fontWeight: 600,
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: 0.5,
                                                            }}
                                                        >
                                                            ⚠️ ยังไม่ทราบเวลาเช็คเอาต์ (บล็อกสูงสุด 24 ชม.)
                                                        </Typography>
                                                    </Box>
                                                )}
                                            </Box>
                                        )}
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                </Box>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose} variant="outlined" sx={{ borderRadius: 2 }}>
                    ปิด
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default RoomTimeSlotDialog;
