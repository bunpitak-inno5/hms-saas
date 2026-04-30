import React, { useState, useMemo } from 'react';
import { observer } from 'mobx-react-lite';

import {
    Box,
    Typography,
    Card,
    CardContent,
    Alert,
    Button,
    ToggleButtonGroup,
    ToggleButton,
    Divider,
    Tooltip,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Chip,
    IconButton,
    alpha,
    useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Grid2';
import { Refresh as RefreshIcon, Close as CloseIcon } from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { format, startOfDay } from 'date-fns';
import { th } from 'date-fns/locale';
import { roomsStore, reservationsStore } from '@/stores';
import { roomsController } from '../Controllers/RoomsController';
import type { CheckinResponseDto } from '@hms/shared';
import type { GridSize } from '@/stores/roomManagementStore';
import GridDensityIcon from '@/components/FrontDesk/Rooms/GridDensityIcon';
import RoomCalendarCard from '@/components/FrontDesk/Rooms/RoomCalendarCard';
import RoomTimeSlotDialog from '@/components/FrontDesk/Rooms/RoomTimeSlotDialog';
import type { RoomCalendarData, RoomAvailabilityStatus } from '@/constants/FrontDesk/roomCalendar';
import { getRoomCalendarData, calculateCalendarStats } from '../Services/roomCalendarService';

interface RoomReservationCalendarViewProps {
    gridSize: GridSize;
    onSetGridSize: (size: GridSize) => void;
    onRefresh: () => void;
    onStatsChange?: (stats: {
        available_all_day: number;
        partially_available: number;
        fully_booked: number;
    }) => void;
    statusFilter?: 'all' | RoomAvailabilityStatus;
    onSetStatusFilter?: (status: 'all' | RoomAvailabilityStatus) => void;
    onFetchReservations: () => Promise<void>;
    onFetchCheckins: () => Promise<CheckinResponseDto[]>;
}

/**
 * Room Reservation Calendar View (New Version)
 * แสดงการจองห้องรองรับทั้งค้างคืนและรายชั่วโมง
 * สถานะ 3 แบบ: ว่างทั้งวัน, ว่างบางช่วง, เต็ม
 */
const RoomReservationCalendarView: React.FC<RoomReservationCalendarViewProps> = observer(({
    gridSize,
    onSetGridSize,
    onRefresh,
    onStatsChange,
    statusFilter = 'all',
    onSetStatusFilter,
    onFetchReservations,
    onFetchCheckins,
}) => {
    const theme = useTheme();
    const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

    const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
    const [selectedRoom, setSelectedRoom] = useState<RoomCalendarData | null>(null);
    const [detailDialogOpen, setDetailDialogOpen] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [checkins, setCheckins] = useState<CheckinResponseDto[]>([]); // Store checkins data



    /**
     * Load reservations and checkins on mount
     */
    React.useEffect(() => {
        const loadData = async () => {
            try {
                await onFetchReservations();
                const checkinsData = await onFetchCheckins();
                setCheckins(checkinsData || []);
                setRefreshKey(prev => prev + 1);
            } catch (error) {
                console.error('❌ Failed to load data:', error);
            }
        };
        loadData();
    }, [onFetchReservations, onFetchCheckins]);

    /**
     * Handle refresh
     */
    const handleRefresh = React.useCallback(async () => {
        try {
            await onFetchReservations();
            const checkinsData = await onFetchCheckins();
            await roomsController.fetchRooms();
            setCheckins(checkinsData || []);
            setRefreshKey(prev => prev + 1);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (error) {
            console.error('❌ Failed to refresh:', error);
        }
    }, [onRefresh, onFetchReservations, onFetchCheckins]);

    /**
     * Calculate room calendar data for selected date
     */
    const roomsWithCalendarData = useMemo((): RoomCalendarData[] => {
        const allReservations = Array.from(reservationsStore.reservations.values());

        return roomsStore.rooms.map(room => {
            return getRoomCalendarData(
                room.id,
                room.number,
                room.floor,
                room.roomType?.name || 'ไม่ทราบประเภท',
                selectedDate,
                allReservations,
                checkins
            );
        });
    }, [selectedDate, checkins, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps -- refreshKey จำเป็นเพื่อ force refresh

    /**
     * Calculate statistics
     */
    const stats = useMemo(() => {
        return calculateCalendarStats(roomsWithCalendarData);
    }, [roomsWithCalendarData]);

    /**
     * Send stats to parent
     */
    React.useEffect(() => {
        if (onStatsChange) {
            onStatsChange({
                available_all_day: stats.available_all_day,
                partially_available: stats.partially_available,
                fully_booked: stats.fully_booked,
            });
        }
    }, [stats, onStatsChange]);

    /**
     * Filter by status and sort by room number
     */
    const filteredRooms = useMemo(() => {
        const filtered = statusFilter === 'all'
            ? roomsWithCalendarData
            : roomsWithCalendarData.filter(r => r.status === statusFilter);

        // Sort by room number (natural sort)
        filtered.sort((a, b) => {
            // Extract numeric and text parts from room number
            const parseRoomNumber = (number: string) => {
                const match = number.match(/^(\d+)(.*)$/);
                if (match) {
                    return {
                        num: parseInt(match[1], 10),
                        suffix: match[2]
                    };
                }
                return { num: 0, suffix: number };
            };

            const aData = parseRoomNumber(a.roomNumber);
            const bData = parseRoomNumber(b.roomNumber);

            // Compare numeric part first
            if (aData.num !== bData.num) {
                return aData.num - bData.num;
            }

            // If numeric parts are equal, compare suffix alphabetically
            return aData.suffix.localeCompare(bData.suffix);
        });

        return filtered;
    }, [roomsWithCalendarData, statusFilter]);

    /**
     * Grid columns based on size
     */
    const getGridColumns = () => {
        switch (gridSize) {
            case 'xsmall':
                return { xs: 2, sm: 2, md: 1, lg: 1, xl: 1 };
            case 'small':
                return { xs: 6, sm: 4, md: 3, lg: 2, xl: 1.5 };
            case 'large':
                return { xs: 12, sm: 12, md: 6, lg: 4, xl: 3 };
            default: // medium
                return { xs: 12, sm: 6, md: 4, lg: 3, xl: 2 };
        }
    };

    const handleGridSizeChange = (_: React.MouseEvent<HTMLElement>, newSize: GridSize | null) => {
        if (newSize) {
            onSetGridSize(newSize);
        }
    };

    /**
     * Handle room card click - open detail dialog
     */
    const handleRoomClick = (room: RoomCalendarData) => {
        setSelectedRoom(room);
        setDetailDialogOpen(true);
    };

    /**
     * Handle close detail dialog
     */
    const handleCloseDetail = () => {
        setDetailDialogOpen(false);
        setSelectedRoom(null);
    };

    /**
     * Get status label for filter
     */
    const getStatusLabel = (status: 'all' | RoomAvailabilityStatus): string => {
        switch (status) {
            case 'all':
                return 'ทั้งหมด';
            case 'available_all_day':
                return 'ว่างทั้งวัน';
            case 'partially_available':
                return 'ว่างบางช่วง';
            case 'fully_booked':
                return 'เต็ม';
        }
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
            {/* Main Card: Controls + Grid */}
            <Card
                sx={{
                    mb: { xs: 2.5, md: 3 },
                    borderRadius: 2,
                    boxShadow: 'none',
                    border: 'none',
                    bgcolor: 'background.paper',
                }}
            >
                <CardContent sx={{ p: { xs: 1.25, md: 2.5 }, position: 'relative' }}>
                    {/* Controls */}
                    <Box sx={{ mb: { xs: 1.25, md: 1 } }}>
                        <Grid container spacing={{ xs: 1.25, md: 1 }} alignItems="center">
                            {/* Date Picker */}
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <DatePicker
                                    label="เลือกวันที่"
                                    value={selectedDate}
                                    onChange={(newValue) => {
                                        if (newValue) {
                                            setSelectedDate(startOfDay(newValue));
                                        }
                                    }}
                                    slotProps={{
                                        textField: {
                                            fullWidth: true,
                                            size: 'medium',
                                        },
                                    }}
                                />
                            </Grid>

                            {/* Status Filter */}
                            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                <FormControl fullWidth size="medium">
                                    <InputLabel>กรองตามสถานะ</InputLabel>
                                    <Select
                                        value={statusFilter || 'all'}
                                        label="กรองตามสถานะ"
                                        onChange={(e) => {
                                            const newStatus = e.target.value as 'all' | RoomAvailabilityStatus;
                                            onSetStatusFilter?.(newStatus);
                                        }}
                                    >
                                        <MenuItem value="all">ทั้งหมด</MenuItem>
                                        <MenuItem value="available_all_day">ว่างทั้งวัน</MenuItem>
                                        <MenuItem value="partially_available">ว่างบางช่วง</MenuItem>
                                        <MenuItem value="fully_booked">เต็ม</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>

                            {isPhone ? (
                                <Grid size={{ xs: 12, md: 5 }}>
                                    <Box
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: { xs: 0.75, sm: 1 },
                                            flexWrap: { xs: 'wrap', md: 'nowrap' },
                                            width: '100%',
                                        }}
                                    >
                                        <Typography
                                            variant="body2"
                                            color="text.secondary"
                                            sx={{
                                                whiteSpace: 'nowrap',
                                                flexShrink: 0,
                                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                            }}
                                        >
                                            ขนาดการแสดง:
                                        </Typography>
                                        <Box
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.5,
                                                flex: '1 1 auto',
                                                minWidth: 0,
                                            }}
                                        >
                                            <ToggleButtonGroup
                                                value={gridSize}
                                                exclusive
                                                onChange={handleGridSizeChange}
                                                size="small"
                                                sx={{
                                                    flex: '1 1 auto',
                                                    minWidth: 0,
                                                    '& .MuiToggleButton-root': {
                                                        color: 'text.secondary',
                                                        borderColor: 'divider',
                                                        '&.Mui-selected': {
                                                            bgcolor: (t) =>
                                                                t.palette.mode === 'dark'
                                                                    ? alpha(t.palette.primary.main, 0.2)
                                                                    : alpha(t.palette.primary.main, 0.08),
                                                            color: 'primary.main',
                                                            borderColor: 'primary.main',
                                                            '&:hover': {
                                                                bgcolor: (t) =>
                                                                    t.palette.mode === 'dark'
                                                                        ? alpha(t.palette.primary.main, 0.25)
                                                                        : alpha(t.palette.primary.main, 0.12),
                                                            },
                                                        },
                                                        '&:hover': { bgcolor: 'action.hover' },
                                                    },
                                                }}
                                            >
                                                {(['xsmall', 'small', 'medium', 'large'] as const).map((size) => (
                                                    <Tooltip key={size} title={size}>
                                                        <ToggleButton value={size}>
                                                            <GridDensityIcon level={size} size={18} />
                                                        </ToggleButton>
                                                    </Tooltip>
                                                ))}
                                            </ToggleButtonGroup>
                                            <Tooltip title="รีเฟรชข้อมูล">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => void handleRefresh()}
                                                    color="primary"
                                                    aria-label="รีเฟรชข้อมูล"
                                                    sx={{
                                                        flexShrink: 0,
                                                        border: '1px solid',
                                                        borderColor: 'divider',
                                                        borderRadius: 1,
                                                    }}
                                                >
                                                    <RefreshIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        </Box>
                                    </Box>
                                </Grid>
                            ) : (
                                <>
                                    <Grid size={{ xs: 12, md: 3 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                                                ขนาดการแสดง:
                                            </Typography>
                                            <ToggleButtonGroup
                                                value={gridSize}
                                                exclusive
                                                onChange={handleGridSizeChange}
                                                size="small"
                                                sx={{
                                                    '& .MuiToggleButton-root': {
                                                        color: 'text.secondary',
                                                        borderColor: 'divider',
                                                        '&.Mui-selected': {
                                                            bgcolor: (t) =>
                                                                t.palette.mode === 'dark'
                                                                    ? alpha(t.palette.primary.main, 0.2)
                                                                    : alpha(t.palette.primary.main, 0.08),
                                                            color: 'primary.main',
                                                            borderColor: 'primary.main',
                                                            '&:hover': {
                                                                bgcolor: (t) =>
                                                                    t.palette.mode === 'dark'
                                                                        ? alpha(t.palette.primary.main, 0.25)
                                                                        : alpha(t.palette.primary.main, 0.12),
                                                            },
                                                        },
                                                        '&:hover': { bgcolor: 'action.hover' },
                                                    },
                                                }}
                                            >
                                                {(['xsmall', 'small', 'medium', 'large'] as const).map((size) => (
                                                    <Tooltip key={size} title={size}>
                                                        <ToggleButton value={size}>
                                                            <GridDensityIcon level={size} size={18} />
                                                        </ToggleButton>
                                                    </Tooltip>
                                                ))}
                                            </ToggleButtonGroup>
                                        </Box>
                                    </Grid>

                                    <Grid size={{ xs: 12, md: 2 }}>
                                        <Button
                                            fullWidth
                                            size="small"
                                            variant="outlined"
                                            startIcon={<RefreshIcon />}
                                            onClick={() => void handleRefresh()}
                                        >
                                            รีเฟรช
                                        </Button>
                                    </Grid>
                                </>
                            )}
                        </Grid>
                    </Box>
                </CardContent>

                <Divider sx={{ my: 0 }} />

                <CardContent sx={{ p: { xs: 1.25, md: 1.5 } }}>
                    {/* Results Info */}
                    <Box
                        sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            mb: { xs: 1.5, md: 1.25 },
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: { xs: 1.25, md: 1 },
                        }}
                    >
                        <Typography variant="body2" color="text.secondary">
                            แสดงผล {filteredRooms.length} ห้อง
                            {statusFilter !== 'all' && ` (กรองตามสถานะ)`} สำหรับวันที่{' '}
                            {format(selectedDate, 'dd MMMM yyyy', { locale: th })}
                        </Typography>

                        {statusFilter !== 'all' && onSetStatusFilter && (
                            <Chip
                                label={`กรอง: ${getStatusLabel(statusFilter)}`}
                                onDelete={() => onSetStatusFilter('all')}
                                deleteIcon={<CloseIcon />}
                                color="primary"
                                variant="outlined"
                                size="small"
                            />
                        )}
                    </Box>

                    {/* Rooms Grid */}
                    {filteredRooms.length > 0 ? (
                        <Grid container spacing={{ xs: 1.25, md: 1.5 }}>
                            {filteredRooms.map((room) => (
                                <Grid size={getGridColumns()} key={room.roomId}>
                                    <RoomCalendarCard
                                        room={room}
                                        gridSize={gridSize}
                                        onClick={() => handleRoomClick(room)}
                                    />
                                </Grid>
                            ))}
                        </Grid>
                    ) : (
                        <Alert severity="info">
                            <Typography variant="h6">ไม่พบข้อมูลห้องพัก</Typography>
                            <Typography variant="body2">
                                {statusFilter !== 'all'
                                    ? 'ไม่มีห้องที่ตรงกับเงื่อนไขที่เลือก'
                                    : 'ไม่พบข้อมูลห้องพักในระบบ'}
                            </Typography>
                        </Alert>
                    )}
                </CardContent>
            </Card>

            {/* Room Time Slot Detail Dialog */}
            <RoomTimeSlotDialog
                open={detailDialogOpen}
                room={selectedRoom}
                onClose={handleCloseDetail}
            />
        </LocalizationProvider>
    );
});

export default RoomReservationCalendarView;
