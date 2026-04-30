import React from 'react';
import {
    Card,
    CardContent,
    Box,
    Typography,
    Avatar,
    Tooltip,
    alpha,
    LinearProgress,
} from '@mui/material';
import {
    Hotel as HotelIcon,
    Warning as WarningIcon,
} from '@mui/icons-material';
import type { RoomCalendarData } from '@/constants/FrontDesk/roomCalendar';
import type { GridSize } from '@/stores/roomManagementStore';

interface RoomCalendarCardProps {
    room: RoomCalendarData;
    gridSize: GridSize;
    onClick: () => void;
}

/**
 * Room Calendar Card Component
 * แสดงข้อมูลห้องในปฏิทินการจอง รองรับ 3 สถานะ
 */
const RoomCalendarCard: React.FC<RoomCalendarCardProps> = ({ room, gridSize, onClick }) => {
    // สีตามสถานะ
    const getStatusColor = () => {
        switch (room.status) {
            case 'available_all_day':
                return '#10b981'; // green
            case 'partially_available':
                return '#f59e0b'; // orange
            case 'fully_booked':
                return '#ef4444'; // red
        }
    };

    const getStatusText = () => {
        switch (room.status) {
            case 'available_all_day':
                return 'ว่างทั้งวัน';
            case 'partially_available':
                return 'ว่างบางช่วง';
            case 'fully_booked':
                return 'เต็ม';
        }
    };

    const statusColor = getStatusColor();
    const statusText = getStatusText();

    // ขนาด card ตาม gridSize
    const cardStyle = React.useMemo(() => {
        switch (gridSize) {
            case 'xsmall':
                return {
                    minHeight: '100px',
                    padding: '8px',
                    avatarSize: 28,
                    showOccupancy: false,
                    showSlotCount: false,
                };
            case 'small':
                return {
                    minHeight: '150px',
                    padding: '14px',
                    avatarSize: 32,
                    showOccupancy: true,
                    showSlotCount: false,
                };
            case 'large':
                return {
                    minHeight: '220px',
                    padding: '20px',
                    avatarSize: 48,
                    showOccupancy: true,
                    showSlotCount: true,
                };
            default: // medium
                return {
                    minHeight: '175px',
                    padding: '16px',
                    avatarSize: 38,
                    showOccupancy: true,
                    showSlotCount: true,
                };
        }
    }, [gridSize]);

    const isXSmall = gridSize === 'xsmall';
    const isSmall = gridSize === 'small';
    const isXSmallOrSmall = isXSmall || isSmall;

    // นับจำนวน slots แต่ละประเภท
    const occupiedSlots = room.timeSlots.filter(
        slot => slot.type === 'reservation' || slot.type === 'checkin'
    );
    const availableSlots = room.timeSlots.filter(slot => slot.type === 'available');
    const hasUnknownCheckout = room.timeSlots.some(slot => slot.isUnknownCheckout);

    return (
        <Card
            onClick={onClick}
            sx={{
                position: 'relative',
                height: cardStyle.minHeight,
                cursor: 'pointer',
                bgcolor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                transition: 'all 0.12s ease-in-out',
                overflow: 'hidden',
                boxShadow: 'none',
                '&:hover': {
                    borderColor: 'primary.main',
                    boxShadow: (theme) =>
                        theme.palette.mode === 'dark'
                            ? '0 2px 8px rgba(0,0,0,0.3)'
                            : '0 2px 8px rgba(0,0,0,0.08)',
                },
            }}
        >
            <CardContent
                sx={{
                    p: cardStyle.padding,
                    position: 'relative',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: isXSmall ? 'center' : 'flex-start',
                    '&:last-child': { pb: cardStyle.padding },
                }}
            >
                {/* Status Badge - มุมบนขวา */}
                <Box
                    sx={{
                        position: 'absolute',
                        top: isXSmallOrSmall ? 10 : 12,
                        right: isXSmallOrSmall ? 10 : 12,
                        zIndex: 2,
                    }}
                >
                    {isXSmall ? (
                        <Tooltip title={statusText} arrow>
                            <Box
                                sx={{
                                    width: 12,
                                    height: 12,
                                    borderRadius: '50%',
                                    bgcolor: statusColor,
                                    boxShadow: `0 0 0 2px ${alpha(statusColor, 0.12)}`,
                                    border: `1px solid ${alpha(statusColor, 0.18)}`,
                                }}
                            />
                        </Tooltip>
                    ) : (
                        <Box
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: isSmall ? 0.75 : 1,
                                bgcolor: (theme) =>
                                    theme.palette.mode === 'dark'
                                        ? alpha(statusColor, 0.15)
                                        : alpha(statusColor, 0.06),
                                px: isSmall ? 0.9 : 1,
                                py: isSmall ? 0.2 : 0.25,
                                borderRadius: 1.5,
                                border: `1px solid ${alpha(statusColor, 0.25)}`,
                            }}
                        >
                            <Box
                                sx={{
                                    width: isSmall ? 11 : 12,
                                    height: isSmall ? 11 : 12,
                                    borderRadius: '50%',
                                    bgcolor: statusColor,
                                    boxShadow: `0 0 0 ${isSmall ? 1.5 : 2}px ${alpha(statusColor, 0.08)}`,
                                    flexShrink: 0,
                                }}
                            />
                            <Typography
                                variant="caption"
                                sx={{
                                    color: statusColor,
                                    fontWeight: 600,
                                    fontSize: isSmall ? '0.72rem' : undefined,
                                }}
                            >
                                {statusText}
                            </Typography>
                        </Box>
                    )}
                </Box>

                {/* Room Info */}
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: isXSmall ? 'center' : 'flex-start',
                        justifyContent: isXSmall ? 'center' : 'flex-start',
                        mb: 1,
                        mt: gridSize === 'large' ? 1 : isXSmallOrSmall ? 3 : 2.5,
                        pr: isXSmall ? 2 : isSmall ? 4 : 5,
                    }}
                >
                    {!isXSmall && (
                        <Avatar
                            sx={{
                                bgcolor: (theme) =>
                                    theme.palette.mode === 'dark'
                                        ? alpha(statusColor, 0.2)
                                        : alpha(statusColor, 0.1),
                                color: statusColor,
                                width: cardStyle.avatarSize,
                                height: cardStyle.avatarSize,
                                mr: isXSmallOrSmall ? 1 : 1.5,
                            }}
                        >
                            <HotelIcon fontSize={isXSmallOrSmall ? 'small' : 'medium'} />
                        </Avatar>
                    )}

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            variant={gridSize === 'large' ? 'h5' : 'h6'}
                            fontWeight="bold"
                            color="text.primary"
                            sx={{
                                fontSize: isXSmallOrSmall ? '0.95rem' : undefined,
                                textAlign: isXSmall ? 'center' : undefined,
                            }}
                        >
                            {room.roomNumber}
                        </Typography>
                        {!isXSmall && (
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{
                                    mt: 0.25,
                                    fontSize: isXSmallOrSmall ? '0.75rem' : undefined,
                                }}
                            >
                                {`ชั้น ${room.floor} • ${room.roomTypeName}`}
                            </Typography>
                        )}
                    </Box>
                </Box>

                {/* Occupancy Bar */}
                {cardStyle.showOccupancy && (
                    <Box sx={{ mb: 1.5 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                            <Typography variant="caption" color="text.secondary">
                                การใช้งาน
                            </Typography>
                            <Typography
                                variant="caption"
                                fontWeight={600}
                                sx={{ color: statusColor }}
                            >
                                {room.occupancyPercentage}%
                            </Typography>
                        </Box>
                        <LinearProgress
                            variant="determinate"
                            value={room.occupancyPercentage}
                            sx={{
                                height: 6,
                                borderRadius: 1.5,
                                bgcolor: (theme) =>
                                    theme.palette.mode === 'dark'
                                        ? 'rgba(255,255,255,0.1)'
                                        : 'grey.200',
                                '& .MuiLinearProgress-bar': {
                                    bgcolor: statusColor,
                                    borderRadius: 1.5,
                                },
                            }}
                        />
                    </Box>
                )}

                {/* Slot Count Info */}
                {cardStyle.showSlotCount && (
                    <Box
                        sx={{
                            display: 'flex',
                            gap: 1,
                            flexWrap: 'wrap',
                        }}
                    >
                        {/* แจ้งเตือนถ้ามี walk-in ที่ยังไม่รู้เวลาออก */}
                        {hasUnknownCheckout && (
                            <Tooltip title="มีห้องที่ยังไม่ทราบเวลาเช็คเอาต์" arrow>
                                <Box
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 0.5,
                                        px: 1,
                                        py: 0.5,
                                        bgcolor: (theme) =>
                                            theme.palette.mode === 'dark'
                                                ? 'rgba(251, 146, 60, 0.15)'
                                                : 'rgba(251, 146, 60, 0.1)',
                                        borderRadius: 1.5,
                                        border: '1px solid rgba(251, 146, 60, 0.3)',
                                    }}
                                >
                                    <WarningIcon
                                        sx={{
                                            fontSize: 14,
                                            color: 'warning.main'
                                        }}
                                    />
                                    <Typography
                                        variant="caption"
                                        fontWeight={600}
                                        sx={{ color: 'warning.main' }}
                                    >
                                        ไม่ระบุเวลาออก
                                    </Typography>
                                </Box>
                            </Tooltip>
                        )}
                        {occupiedSlots.length > 0 && (
                            <Box
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 0.5,
                                    px: 1,
                                    py: 0.5,
                                    bgcolor: (theme) =>
                                        theme.palette.mode === 'dark'
                                            ? 'rgba(255,255,255,0.05)'
                                            : 'grey.100',
                                    borderRadius: 1.5,
                                }}
                            >
                                <Typography variant="caption" color="text.secondary">
                                    จอง:
                                </Typography>
                                <Typography variant="caption" fontWeight={600}>
                                    {occupiedSlots.length}
                                </Typography>
                            </Box>
                        )}
                        {availableSlots.length > 0 && (
                            <Box
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 0.5,
                                    px: 1,
                                    py: 0.5,
                                    bgcolor: (theme) =>
                                        theme.palette.mode === 'dark'
                                            ? alpha('#10b981', 0.15)
                                            : alpha('#10b981', 0.1),
                                    borderRadius: 1.5,
                                }}
                            >
                                <Typography variant="caption" color="text.secondary">
                                    ว่าง:
                                </Typography>
                                <Typography
                                    variant="caption"
                                    fontWeight={600}
                                    sx={{ color: '#10b981' }}
                                >
                                    {availableSlots.length}
                                </Typography>
                            </Box>
                        )}
                    </Box>
                )}
            </CardContent>
        </Card>
    );
};

export default RoomCalendarCard;
