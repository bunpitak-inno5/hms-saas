import React, { useEffect, useState } from 'react';
import { Box, Typography, Chip } from '@mui/material';
import { AccessTime as AccessTimeIcon } from '@mui/icons-material';
import { observer } from 'mobx-react-lite';
import { hotelsStore } from '@/stores';

interface CheckoutCountdownProps {
    /** เวลา checkout ของห้องในรูปแบบ Date object */
    checkoutDateTime: Date;
    /** แสดงแบบ inline (default: false) */
    inline?: boolean;
    /** ขนาด grid เพื่อปรับการแสดงผล */
    gridSize?: 'xsmall' | 'small' | 'medium' | 'large';
}

/**
 * Component สำหรับแสดง countdown timer ก่อนเวลา checkout
 * จะแสดงเฉพาะเมื่อเหลือเวลาน้อยกว่า checkoutCountdownMinutes ที่ตั้งไว้
 */
export const CheckoutCountdown: React.FC<CheckoutCountdownProps> = observer(({
    checkoutDateTime,
    inline = false,
    gridSize = 'medium'
}) => {
    const [timeRemaining, setTimeRemaining] = useState<string>('');
    const [shouldShow, setShouldShow] = useState<boolean>(false);

    useEffect(() => {
        const updateCountdown = () => {
            const now = new Date();
            const diff = checkoutDateTime.getTime() - now.getTime();

            // Get threshold from hotel settings (default 60 minutes)
            const thresholdMinutes = hotelsStore.hotel?.checkoutCountdownMinutes ?? 60;
            const thresholdMs = thresholdMinutes * 60 * 1000;

            // Show countdown if within threshold, or show overdue message if past checkout time
            if (diff <= 0) {
                // Past checkout time - show overdue
                setShouldShow(true);
                const overdueMins = Math.floor(Math.abs(diff) / (1000 * 60));
                const overdueHours = Math.floor(overdueMins / 60);
                const remainingMins = overdueMins % 60;

                if (overdueHours > 0) {
                    setTimeRemaining(`เกิน ${overdueHours}:${remainingMins.toString().padStart(2, '0')} ชม.`);
                } else {
                    setTimeRemaining(`เกิน ${overdueMins} นาที`);
                }
            } else if (diff <= thresholdMs) {
                setShouldShow(true);

                const hours = Math.floor(diff / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);

                if (hours > 0) {
                    setTimeRemaining(`${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
                } else {
                    setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`);
                }
            } else {
                setShouldShow(false);
            }
        };

        // Initial update
        updateCountdown();

        // Update every second
        const interval = setInterval(updateCountdown, 1000);

        return () => clearInterval(interval);
    }, [checkoutDateTime]);

    // Don't show countdown for xsmall grid - after hooks
    if (gridSize === 'xsmall' || !shouldShow) {
        return null;
    }

    const isOverdue = checkoutDateTime.getTime() < new Date().getTime();
    const isSmallGrid = gridSize === 'small';

    if (inline) {
        // For small grid, show only time without prefix text
        const label = isOverdue
            ? timeRemaining
            : isSmallGrid
                ? timeRemaining
                : `เหลือเวลา ${timeRemaining}`;

        return (
            <Chip
                icon={isSmallGrid ? undefined : <AccessTimeIcon sx={{ fontSize: 14 }} />}
                label={label}
                size="small"
                color={isOverdue ? "error" : "warning"}
                sx={{
                    fontWeight: 'bold',
                    fontSize: isSmallGrid ? '0.65rem' : '0.75rem',
                    height: isSmallGrid ? 20 : 24,
                    '& .MuiChip-label': {
                        px: isSmallGrid ? 0.5 : 1,
                        py: 0
                    }
                }}
            />
        );
    }

    return (
        <Box
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                py: 0.5,
                px: 1,
                bgcolor: isOverdue ? 'error.light' : 'warning.light',
                borderRadius: 1,
            }}
        >
            <AccessTimeIcon sx={{ fontSize: 16, color: isOverdue ? 'error.dark' : 'warning.dark' }} />
            <Typography
                variant="caption"
                sx={{
                    color: isOverdue ? 'error.dark' : 'warning.dark',
                    fontWeight: 'bold',
                    fontSize: '0.75rem',
                }}
            >
                {isOverdue ? timeRemaining : `เหลือเวลา ${timeRemaining}`}
            </Typography>
        </Box>
    );
});
