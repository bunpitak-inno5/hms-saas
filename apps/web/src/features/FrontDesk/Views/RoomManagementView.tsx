import React, { useState } from 'react';
import {
    Box,
    Typography,
    alpha,
    Card,
    CardContent,
    TextField,
    Button,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Chip,
    Tooltip,
    ToggleButtonGroup,
    ToggleButton,
    Divider,
    Alert,
    Tabs,
    Tab,
    IconButton,
    InputAdornment,
    useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Grid2';
import {
    Search as SearchIcon,
    Refresh as RefreshIcon,
    Add as AddIcon,
    ViewModule as ViewModuleIcon,
    CalendarMonth as CalendarMonthIcon,
    CheckCircle as CheckCircleIcon,
    Block as BlockIcon,
    Schedule as ScheduleIcon,
    Close as CloseIcon,
} from '@mui/icons-material';

import type { GridSize, QuickActionType } from '@/stores/roomManagementStore';
import type { RoomWithDetails } from '@/stores';
import { roomTypesStore } from '@/stores/roomTypesStore';
import { observer } from 'mobx-react-lite';
import RoomCard from '@/components/FrontDesk/Rooms/RoomCard';
import RoomDetailModal from '@/components/FrontDesk/Rooms/RoomDetailModal';
import RoomReservationCalendarView from './RoomReservationCalendarView';
import { getStatusIcon, getStatusText, getStatusColor } from '@/constants/FrontDesk/roomStatus';
import GridDensityIcon from '@/components/FrontDesk/Rooms/GridDensityIcon';
import type { UIRoomStatus } from '@/constants/FrontDesk/roomStatus';
import { RoomStatus, CleanStatus } from '@hms/shared';
import { pageSubtitleSx } from '@/constants/pageTypography';

/**
 * Room Management View Props
 */
interface RoomManagementViewProps {
    // Data
    rooms: RoomWithDetails[];
    filteredRooms: RoomWithDetails[];
    roomStats: {
        total: number;
        vacant: number;
        occupied: number;
        pending_cleaning: number;
        cleaning: number;
        maintenance: number;
        occupancyRate: number;
    };
    selectedRoom: RoomWithDetails | null;
    showRoomDetail: boolean;
    quickActions: QuickActionType[];

    // UI State
    gridSize: GridSize;
    statusFilter: UIRoomStatus | 'all';
    roomTypeFilter: string | 'all';
    searchQuery: string;

    // Handlers
    onRefresh: () => Promise<void>;
    onRoomClick: (room: RoomWithDetails) => void;
    onActionClick: (action: QuickActionType, room: RoomWithDetails) => void;
    onCloseRoomDetail: () => void;
    onSetGridSize: (size: GridSize) => void;
    onSetStatusFilter: (status: UIRoomStatus | 'all') => void;
    onSetRoomTypeFilter: (roomTypeId: string | 'all') => void;
    onSetSearchQuery: (query: string) => void;
    onCreateRoom: () => void;

    // Calendar callbacks
    onFetchReservations: () => Promise<void>;
    onFetchCheckins: () => Promise<import('@hms/shared').CheckinResponseDto[]>;
}

/**
 * Room Management View
 * หน้าจัดการห้องพัก - แสดง 2 โหมด: Today Status (สถานะปัจจุบัน) และ Reservation Calendar (ปฏิทินการจอง)
 * Presentational Component (รับ Props จาก Controller)
 */
const RoomManagementView: React.FC<RoomManagementViewProps> = observer(({
    filteredRooms,
    roomStats,
    selectedRoom,
    showRoomDetail,
    quickActions,
    gridSize,
    statusFilter,
    roomTypeFilter,
    searchQuery,
    onRefresh,
    onRoomClick,
    onActionClick,
    onCloseRoomDetail,
    onSetGridSize,
    onSetStatusFilter,
    onSetRoomTypeFilter,
    onSetSearchQuery,
    onCreateRoom,
    onFetchReservations,
    onFetchCheckins,
}) => {
    const theme = useTheme();
    const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

    // Tab state: 0 = Today Status, 1 = Reservation Calendar
    const [currentTab, setCurrentTab] = useState(0);

    // Calendar stats state (for tab 1)
    const [calendarStats, setCalendarStats] = useState({
        available_all_day: 0,
        partially_available: 0,
        fully_booked: 0,
    });

    // Calendar filter state (for tab 1)
    const [calendarStatusFilter, setCalendarStatusFilter] = useState<'all' | 'available_all_day' | 'partially_available' | 'fully_booked'>('all');

    const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
        setCurrentTab(newValue);
        // Reset filters when switching tabs
        if (newValue === 0) {
            setCalendarStatusFilter('all');
        } else {
            onSetStatusFilter('all');
        }
    };

    // Click on stat card to filter (Tab 0 - Today Status)
    const handleStatClick = (
        status: 'vacant' | 'occupied' | 'cleaning' | 'maintenance' | 'pending_cleaning'
    ) => {
        if (statusFilter === status) {
            onSetStatusFilter('all');
        } else {
            onSetStatusFilter(status);
        }
    };

    // Click on calendar stat card to filter (Tab 1 - Calendar)
    const handleCalendarStatClick = (status: 'available_all_day' | 'partially_available' | 'fully_booked') => {
        if (calendarStatusFilter === status) {
            setCalendarStatusFilter('all');
        } else {
            setCalendarStatusFilter(status);
        }
    };

    const handleGridSizeChange = (_: React.MouseEvent<HTMLElement>, newSize: GridSize | null) => {
        if (newSize) {
            onSetGridSize(newSize);
        }
    };

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        onSetSearchQuery(event.target.value);
    };

    const handleRoomClick = (room: RoomWithDetails) => {
        // Clean up reservation/guest data if room is vacant
        // In Today Status view, we only want to show current occupancy info
        // Future reservations should be viewed in Calendar tab
        const uiStatus = room.status === RoomStatus.AVAILABLE && room.cleanStatus === CleanStatus.CLEAN ? 'vacant' : 'other';
        const cleanRoom: RoomWithDetails = {
            ...room,
            currentReservation: uiStatus === 'vacant' ? undefined : room.currentReservation,
            currentGuest: uiStatus === 'vacant' ? undefined : room.currentGuest,
        };
        onRoomClick(cleanRoom);
    };

    // Grid columns based on size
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

    const summaryGridGap = { xs: 1, sm: 1.25, md: 2 } as const;

    return (
        <Box
            sx={{
                width: '100%',
                maxWidth: 'none',
                p: { xs: 1, md: 2 },
                bgcolor: 'background.default',
                minHeight: '100vh',
            }}
        >
            {/* Header */}
            <Box
                sx={{
                    mb: { xs: 3, md: 4 },
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: 'space-between',
                    alignItems: { xs: 'flex-start', sm: 'flex-end' },
                    flexWrap: 'wrap',
                    gap: { xs: 1.25, md: 2 },
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="h4"
                        component="h1"
                        gutterBottom
                        sx={{
                            fontWeight: 'bold',
                            color: 'text.primary',
                            mb: { xs: 0.75, md: 1 },
                            fontSize: { xs: '1.625rem', md: '2.125rem' },
                        }}
                    >
                        จัดการห้องพัก
                    </Typography>
                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={pageSubtitleSx}
                    >
                        ดูภาพรวมห้องพักทั้งหมด จัดการสถานะและดำเนินการต่างๆ
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={onCreateRoom}
                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                >
                    เพิ่มห้อง
                </Button>
            </Box>

            {/* Tabs */}
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: { xs: 2, md: 3 } }}>
                <Tabs
                    value={currentTab}
                    onChange={handleTabChange}
                    sx={{
                        '& .MuiTab-root': {
                            textTransform: 'none',
                            minHeight: 48,
                        },
                    }}
                >
                    <Tab
                        label="สถานะปัจจุบัน"
                        icon={<ViewModuleIcon />}
                        iconPosition="start"
                    />
                    <Tab
                        label="ปฏิทินการจอง"
                        icon={<CalendarMonthIcon />}
                        iconPosition="start"
                    />
                </Tabs>
            </Box>

            {/* Statistics Cards - แยกตามแท็บ */}
            <Box
                sx={{
                    mb: summaryGridGap,
                    display: 'grid',
                    gap: summaryGridGap,
                    gridTemplateColumns:
                        currentTab === 0
                            ? { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(5, 1fr)' }
                            : { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' },
                }}
            >
                {currentTab === 0 ? (
                    /* Tab 0: Today Status - 5 cards */
                    [
                        { status: 'vacant' as const, count: roomStats.vacant },
                        { status: 'occupied' as const, count: roomStats.occupied },
                        { status: 'pending_cleaning' as const, count: roomStats.pending_cleaning },
                        { status: 'cleaning' as const, count: roomStats.cleaning },
                        { status: 'maintenance' as const, count: roomStats.maintenance }
                    ].map(({ status, count }) => (
                        <Card
                            key={status}
                            onClick={() => handleStatClick(status as UIRoomStatus)}
                            sx={{
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                bgcolor: (theme) =>
                                    statusFilter === status
                                        ? theme.palette.mode === 'dark'
                                            ? alpha(getStatusColor(status), 0.15)
                                            : alpha(getStatusColor(status), 0.06)
                                        : 'background.paper',
                                border: 'none',
                                borderRadius: 2,
                                boxShadow: 'none',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                '&:hover': {
                                    bgcolor: (theme) =>
                                        statusFilter === status
                                            ? theme.palette.mode === 'dark'
                                                ? alpha(getStatusColor(status), 0.2)
                                                : alpha(getStatusColor(status), 0.08)
                                            : theme.palette.mode === 'dark'
                                                ? 'rgba(255, 255, 255, 0.05)'
                                                : '#FAFBFD',
                                    transform: 'translateY(-2px)',
                                    boxShadow: (theme) => theme.palette.mode === 'dark'
                                        ? '0 4px 12px rgba(0, 0, 0, 0.3)'
                                        : '0 4px 12px rgba(0, 0, 0, 0.08)'
                                }
                            }}
                        >
                            <CardContent
                                sx={{
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    textAlign: 'center',
                                    width: '100%',
                                    minHeight: 0,
                                    p: { xs: 0.75, sm: 1.25 },
                                    '&:last-child': {
                                        pb: { xs: 0.75, sm: 1.25 },
                                    },
                                }}
                            >
                                <Box
                                    sx={{
                                        fontSize: { xs: 15, sm: 18 },
                                        mb: { xs: 0, sm: 0.25 },
                                        lineHeight: 1,
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                    }}
                                >
                                    {getStatusIcon(status)}
                                </Box>
                                <Typography
                                    variant="h6"
                                    fontWeight="700"
                                    sx={{
                                        color: getStatusColor(status),
                                        mb: 0.1,
                                        fontSize: { xs: '0.9375rem', sm: '1rem' },
                                        lineHeight: 1.15,
                                        width: '100%',
                                    }}
                                >
                                    {count}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{
                                        fontSize: { xs: '0.6875rem', sm: '0.8125rem' },
                                        lineHeight: 1.25,
                                        width: '100%',
                                    }}
                                >
                                    {getStatusText(status)}
                                </Typography>
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    /* Tab 1: Reservation Calendar - 3 cards (ว่างทั้งวัน/ว่างบางช่วง/เต็ม) */
                    [
                        { status: 'available_all_day' as const, label: 'ว่างทั้งวัน', color: '#10b981', icon: <CheckCircleIcon />, count: calendarStats.available_all_day },
                        { status: 'partially_available' as const, label: 'ว่างบางช่วง', color: '#f59e0b', icon: <ScheduleIcon />, count: calendarStats.partially_available },
                        { status: 'fully_booked' as const, label: 'เต็ม', color: '#ef4444', icon: <BlockIcon />, count: calendarStats.fully_booked }
                    ].map(({ status, label, color, icon, count }) => (
                        <Card
                            key={status}
                            onClick={() => handleCalendarStatClick(status)}
                            sx={{
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                bgcolor: (theme) =>
                                    calendarStatusFilter === status
                                        ? theme.palette.mode === 'dark'
                                            ? alpha(color, 0.15)
                                            : alpha(color, 0.06)
                                        : 'background.paper',
                                border: 'none',
                                borderRadius: 2,
                                boxShadow: 'none',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                '&:hover': {
                                    bgcolor: (theme) =>
                                        calendarStatusFilter === status
                                            ? theme.palette.mode === 'dark'
                                                ? alpha(color, 0.2)
                                                : alpha(color, 0.08)
                                            : theme.palette.mode === 'dark'
                                                ? 'rgba(255, 255, 255, 0.05)'
                                                : '#FAFBFD',
                                    transform: 'translateY(-2px)',
                                    boxShadow: (theme) => theme.palette.mode === 'dark'
                                        ? '0 4px 12px rgba(0, 0, 0, 0.3)'
                                        : '0 4px 12px rgba(0, 0, 0, 0.08)'
                                }
                            }}
                        >
                            <CardContent
                                sx={{
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    textAlign: 'center',
                                    width: '100%',
                                    minHeight: 0,
                                    p: { xs: 0.75, sm: 1.25 },
                                    '&:last-child': {
                                        pb: { xs: 0.75, sm: 1.25 },
                                    },
                                }}
                            >
                                <Box
                                    sx={{
                                        fontSize: { xs: 15, sm: 18 },
                                        mb: { xs: 0, sm: 0.25 },
                                        lineHeight: 1,
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        color,
                                    }}
                                >
                                    {icon}
                                </Box>
                                <Typography
                                    variant="h6"
                                    fontWeight="700"
                                    sx={{
                                        color,
                                        mb: 0.1,
                                        fontSize: { xs: '0.9375rem', sm: '1rem' },
                                        lineHeight: 1.15,
                                        width: '100%',
                                    }}
                                >
                                    {count}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{
                                        fontSize: { xs: '0.6875rem', sm: '0.8125rem' },
                                        lineHeight: 1.25,
                                        width: '100%',
                                    }}
                                >
                                    {label}
                                </Typography>
                            </CardContent>
                        </Card>
                    ))
                )}
            </Box>

            {/* Tab Content: Today Status */}
            {currentTab === 0 && (
                <>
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
                                    {/* Search */}
                                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                        <TextField
                                            fullWidth
                                            size="medium"
                                            placeholder="ค้นหาห้อง"
                                            value={searchQuery}
                                            onChange={handleSearchChange}
                                            InputProps={{
                                                startAdornment: (
                                                    <InputAdornment position="start">
                                                        <SearchIcon sx={{ color: 'text.secondary' }} />
                                                    </InputAdornment>
                                                ),
                                            }}
                                        />
                                    </Grid>

                                    {/* Status Filter */}
                                    <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                                        <FormControl fullWidth size="medium">
                                            <InputLabel>กรองตามสถานะ</InputLabel>
                                            <Select
                                                value={statusFilter}
                                                label="กรองตามสถานะ"
                                                onChange={(e) =>
                                                    onSetStatusFilter(e.target.value as typeof statusFilter)
                                                }
                                            >
                                                <MenuItem value="all">ทั้งหมด</MenuItem>
                                                <MenuItem value="vacant">ว่าง</MenuItem>
                                                <MenuItem value="occupied">มีแขก</MenuItem>
                                                <MenuItem value="pending_cleaning">รอทำความสะอาด</MenuItem>
                                                <MenuItem value="cleaning">กำลังทำความสะอาด</MenuItem>
                                                <MenuItem value="maintenance">ซ่อมแซม</MenuItem>
                                            </Select>
                                        </FormControl>
                                    </Grid>

                                    {/* Room Type Filter */}
                                    <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                                        <FormControl fullWidth size="medium">
                                            <InputLabel>กรองตามประเภท</InputLabel>
                                            <Select
                                                value={roomTypeFilter}
                                                label="กรองตามประเภท"
                                                onChange={(e) =>
                                                    onSetRoomTypeFilter(e.target.value)
                                                }
                                            >
                                                <MenuItem value="all">ทั้งหมด</MenuItem>
                                                {roomTypesStore.roomTypes.map((type) => (
                                                    <MenuItem key={type.id} value={type.id}>
                                                        {type.name}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </Grid>

                                    {/* Grid Size + Refresh — มือถือ: รีเฟรชเป็นไอคอนข้าง toggle */}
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
                                                            onClick={() => void onRefresh()}
                                                            color="primary"
                                                            aria-label="รีเฟรชข้อมูล"
                                                            sx={{
                                                                flexShrink: 0,
                                                                border: '1px solid',
                                                                borderColor: 'divider',
                                                                borderRadius: 1.5,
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
                                            <Grid size={{ xs: 12, md: 3.5 }}>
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
                                            <Grid size={{ xs: 12, md: 1.5 }}>
                                                <Button
                                                    fullWidth
                                                    size="small"
                                                    variant="outlined"
                                                    startIcon={<RefreshIcon />}
                                                    onClick={() => void onRefresh()}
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
                                    alignItems: 'center',
                                    mb: { xs: 1.5, md: 1.25 },
                                    flexWrap: 'wrap',
                                    gap: { xs: 1.25, md: 1 },
                                }}
                            >
                                <Typography variant="body2" color="text.secondary">
                                    แสดงผล {filteredRooms?.length || 0} ห้อง จากทั้งหมด {roomStats.total} ห้อง
                                </Typography>

                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                    {statusFilter !== 'all' && (
                                        <Chip
                                            label={`สถานะ: ${getStatusText(statusFilter)}`}
                                            onDelete={() => onSetStatusFilter('all')}
                                            deleteIcon={<CloseIcon />}
                                            color="primary"
                                            variant="outlined"
                                            size="small"
                                        />
                                    )}
                                    {roomTypeFilter !== 'all' && (
                                        <Chip
                                            label={`ประเภท: ${roomTypesStore.roomTypes.find(t => t.id === roomTypeFilter)?.name || ''}`}
                                            onDelete={() => onSetRoomTypeFilter('all')}
                                            deleteIcon={<CloseIcon />}
                                            color="primary"
                                            variant="outlined"
                                            size="small"
                                        />
                                    )}
                                </Box>
                            </Box>

                            {/* Rooms Grid */}
                            {filteredRooms && filteredRooms.length > 0 ? (
                                <Grid container spacing={{ xs: 1.25, md: 1.5 }}>
                                    {filteredRooms.map((room) => (
                                        <Grid size={getGridColumns()} key={room.id}>
                                            <RoomCard
                                                room={room}
                                                gridSize={gridSize}
                                                quickActions={quickActions}
                                                onRoomClick={handleRoomClick}
                                                onActionClick={onActionClick}
                                            />
                                        </Grid>
                                    ))}
                                </Grid>
                            ) : (
                                <Alert severity="info">
                                    <Typography variant="h6">ไม่พบห้องที่ตรงกับเงื่อนไข</Typography>
                                    <Typography variant="body2">ลองเปลี่ยนเงื่อนไขการกรอง</Typography>
                                </Alert>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}

            {/* Tab Content: Reservation Calendar */}
            <Box sx={{ display: currentTab === 1 ? 'block' : 'none' }}>
                <RoomReservationCalendarView
                    gridSize={gridSize}
                    onSetGridSize={onSetGridSize}
                    onRefresh={onRefresh}
                    onStatsChange={setCalendarStats}
                    statusFilter={calendarStatusFilter}
                    onSetStatusFilter={setCalendarStatusFilter}
                    onFetchReservations={onFetchReservations}
                    onFetchCheckins={onFetchCheckins}
                />
            </Box>            {/* Room Detail Modal */}
            <RoomDetailModal
                open={showRoomDetail}
                room={selectedRoom}
                quickActions={quickActions}
                onClose={onCloseRoomDetail}
                onActionClick={onActionClick}
                onRoomUpdated={onRefresh}
            />
        </Box>
    );
});

RoomManagementView.displayName = 'RoomManagementView';

export default RoomManagementView;
