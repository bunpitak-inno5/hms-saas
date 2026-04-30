import React from 'react';
import { observer } from 'mobx-react-lite';
import {
    Box,
    Typography,
    alpha,
    Card,
    CardContent,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Chip,
    ToggleButtonGroup,
    ToggleButton,
    Divider,
    Alert,
    Tooltip,
    Button,
    IconButton,
    InputAdornment,
    useMediaQuery,
    Tabs,
    Tab,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Grid2';
import {
    Search as SearchIcon,
    Hotel as HotelIcon,
    Logout as LogoutIcon,
    Login as LoginIcon,
    AttachMoney as MoneyIcon,
    Refresh as RefreshIcon,
    Close as CloseIcon,
    Dashboard as DashboardIcon,
    BarChart as BarChartIcon,
} from '@mui/icons-material';
import type { RevenueReportQueryDto, RevenueReportResponseDto } from '@hms/shared';
import ExecutiveDashboardView from './ExecutiveDashboardView';

import type { GridSize, QuickActionType } from '@/stores/roomManagementStore';
import type { RoomWithDetails } from '@/stores';
import type { DashboardStats } from '@/stores/dashboardStore';
import RoomCard from '@/components/FrontDesk/Rooms/RoomCard';
import { getStatusText } from '@/constants/FrontDesk/roomStatus';
import GridDensityIcon from '@/components/FrontDesk/Rooms/GridDensityIcon';
import type { UIRoomStatus } from '@/constants/FrontDesk/roomStatus';
import { roomTypesStore } from '@/stores';
import { pageSubtitleSx } from '@/constants/pageTypography';
import { tokenStorage } from '@/utils/tokenStorage';

/**
 * Dashboard View Props
 */
interface DashboardViewProps {
    // Tab state
    activeTab: number;
    onTabChange: (tab: number) => void;
    onFetchExecutiveReport: (query: RevenueReportQueryDto) => Promise<RevenueReportResponseDto | null>;
    // Data
    rooms: RoomWithDetails[];
    filteredRooms: RoomWithDetails[];
    stats: DashboardStats;
    roomStats: {
        total: number;
        vacant: number;
        occupied: number;
        pending_cleaning: number;
        cleaning: number;
        maintenance: number;
        occupancyRate: number;
    };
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
    onSetGridSize: (size: GridSize) => void;
    onSetStatusFilter: (status: UIRoomStatus | 'all') => void;
    onSetRoomTypeFilter: (roomTypeId: string | 'all') => void;
    onSetSearchQuery: (query: string) => void;
}

/**
 * Dashboard View
 * หน้าแดชบอร์ด - แสดงสถิติและภาพรวมห้องพัก
 */
const DashboardView: React.FC<DashboardViewProps> = observer((
    {
        filteredRooms,
        stats,
        roomStats,
        quickActions,
        gridSize,
        statusFilter,
        roomTypeFilter,
        searchQuery,
        activeTab,
        onTabChange,
        onFetchExecutiveReport,
        onRefresh,
        onRoomClick,
        onActionClick,
        onSetGridSize,
        onSetStatusFilter,
        onSetRoomTypeFilter,
        onSetSearchQuery,
    }
) => {
    const theme = useTheme();
    const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

    const currentUser = tokenStorage.getUser();
    const canViewExecutive = currentUser?.roleCode === 'admin' || currentUser?.roleCode === 'manager';

    const handleGridSizeChange = (_: React.MouseEvent<HTMLElement>, newSize: GridSize | null) => {
        if (newSize) {
            onSetGridSize(newSize);
        }
    };

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        onSetSearchQuery(event.target.value);
    };

    const handleRoomClick = (room: RoomWithDetails) => {
        onRoomClick(room);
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

    // Format currency
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('th-TH', {
            style: 'currency',
            currency: 'THB',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    // Format current date in Thai
    const getCurrentDate = () => {
        const date = new Date();
        return new Intl.DateTimeFormat('th-TH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long',
        }).format(date);
    };

    const statLabelSx = {
        fontSize: { xs: '0.6875rem', sm: '0.75rem' },
        mb: 0.2,
        lineHeight: 1.2,
    } as const;
    const statValueSx = {
        fontWeight: 700,
        fontSize: { xs: '1.15rem', sm: '1.35rem', md: '1.5rem' },
        lineHeight: 1.15,
        fontVariantNumeric: 'tabular-nums' as const,
    } as const;

    const summaryGridGap = { xs: 1, sm: 1.25, md: 2 } as const;

    return (
        <Box
            sx={{
                width: '100%',
                maxWidth: 'none',
                p: { xs: 1, md: 2 },
                bgcolor: 'background.default',
                minHeight: '100vh'
            }}
        >
            {/* Header */}
            <Box sx={{
                mb: { xs: 3, md: 4 },
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'flex-end' },
                flexWrap: 'wrap',
                gap: { xs: 1.25, md: 2 }
            }}>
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
                        แดชบอร์ด
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        {canViewExecutive && activeTab === 0
                            ? 'ข้อมูลทางการเงินและการดำเนินงานสำหรับผู้บริหาร'
                            : 'ภาพรวมการดำเนินงานและสถานะห้องพักทั้งหมด'}
                    </Typography>
                </Box>
                <Box sx={{ textAlign: { xs: 'left', sm: 'right' }, alignSelf: { xs: 'stretch', sm: 'auto' } }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary', fontSize: { xs: '0.8125rem', sm: '0.875rem', md: '1rem' }, lineHeight: 1.45 }}>
                        {getCurrentDate()}
                    </Typography>
                </Box>
            </Box>

            {/* Tab Selector — only shown to admin/manager */}
            {canViewExecutive && (
                <Box
                    sx={{
                        mb: { xs: 2, md: 3 },
                        borderBottom: 1,
                        borderColor: 'divider',
                    }}
                >
                    <Tabs
                        value={activeTab}
                        onChange={(_, v: number) => onTabChange(v)}
                        sx={{
                            minHeight: 42,
                            '& .MuiTab-root': {
                                minHeight: 42,
                                textTransform: 'none',
                                fontWeight: 600,
                                fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                                gap: 0.75,
                            },
                        }}
                    >
                        <Tab
                            icon={<BarChartIcon sx={{ fontSize: 18 }} />}
                            iconPosition="start"
                            label="ภาพรวมธุรกิจ"
                        />
                        <Tab
                            icon={<DashboardIcon sx={{ fontSize: 18 }} />}
                            iconPosition="start"
                            label="สถานะห้องพัก"
                        />
                    </Tabs>
                </Box>
            )}

            {/* ── Tab 0: Executive Dashboard ─────────────────────── */}
            {canViewExecutive && activeTab === 0 && (
                <ExecutiveDashboardView
                    roomStats={roomStats}
                    stats={stats}
                    onFetchReport={onFetchExecutiveReport}
                />
            )}

            {/* ── Tab 1: Room Operations ─────────────────────────── */}
            {(!canViewExecutive || activeTab === 1) && (
                <>
                    {/* Statistics Cards - Key Metrics */}
                    <Box
                        sx={{
                            mb: summaryGridGap,
                            display: 'grid',
                            gap: summaryGridGap,
                            alignItems: 'stretch',
                            gridTemplateColumns: {
                                xs: 'repeat(2, 1fr)',
                                sm: 'repeat(2, 1fr)',
                                md: 'repeat(4, 1fr)',
                            },
                        }}
                    >
                        {/* Today Check-ins */}
                        <Card
                            sx={{
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                bgcolor: 'background.paper',
                                borderRadius: 2,
                                border: 'none',
                                boxShadow: 'none',
                                transition: 'all 0.2s',
                                '&:hover': {
                                    bgcolor: (theme) =>
                                        theme.palette.mode === 'dark'
                                            ? 'rgba(255, 255, 255, 0.05)'
                                            : '#FAFBFD',
                                    transform: 'translateY(-2px)',
                                    boxShadow: (theme) =>
                                        theme.palette.mode === 'dark'
                                            ? '0 4px 12px rgba(0, 0, 0, 0.3)'
                                            : '0 4px 12px rgba(0, 0, 0, 0.08)',
                                }
                            }}
                        >
                            <CardContent
                                sx={{
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    minHeight: 0,
                                    p: { xs: 1.25, md: 2.5 },
                                    '&:last-child': {
                                        pb: { xs: 1.25, md: 2.5 },
                                    },
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 1.5 }, width: '100%' }}>
                                    <Box
                                        sx={{
                                            width: { xs: 36, sm: 40 },
                                            height: { xs: 36, sm: 40 },
                                            borderRadius: 1.5,
                                            bgcolor: alpha('#10b981', 0.1),
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <LoginIcon sx={{ color: '#10b981', fontSize: { xs: 19, sm: 22 } }} />
                                    </Box>
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography variant="body2" color="text.secondary" sx={statLabelSx}>
                                            เช็คอินวันนี้
                                        </Typography>
                                        <Typography component="p" sx={{ ...statValueSx, color: '#10b981', m: 0 }}>
                                            {stats.todayCheckIns}
                                        </Typography>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>

                        {/* Today Check-outs */}
                        <Card
                            sx={{
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                bgcolor: 'background.paper',
                                borderRadius: 2,
                                border: 'none',
                                boxShadow: 'none',
                                transition: 'all 0.2s',
                                '&:hover': {
                                    bgcolor: (theme) =>
                                        theme.palette.mode === 'dark'
                                            ? 'rgba(255, 255, 255, 0.05)'
                                            : '#FAFBFD',
                                    transform: 'translateY(-2px)',
                                    boxShadow: (theme) =>
                                        theme.palette.mode === 'dark'
                                            ? '0 4px 12px rgba(0, 0, 0, 0.3)'
                                            : '0 4px 12px rgba(0, 0, 0, 0.08)',
                                }
                            }}
                        >
                            <CardContent
                                sx={{
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    minHeight: 0,
                                    p: { xs: 1.25, md: 2.5 },
                                    '&:last-child': {
                                        pb: { xs: 1.25, md: 2.5 },
                                    },
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 1.5 }, width: '100%' }}>
                                    <Box
                                        sx={{
                                            width: { xs: 36, sm: 40 },
                                            height: { xs: 36, sm: 40 },
                                            borderRadius: 1.5,
                                            bgcolor: alpha('#f59e0b', 0.1),
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <LogoutIcon sx={{ color: '#f59e0b', fontSize: { xs: 19, sm: 22 } }} />
                                    </Box>
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography variant="body2" color="text.secondary" sx={statLabelSx}>
                                            เช็คเอาท์วันนี้
                                        </Typography>
                                        <Typography component="p" sx={{ ...statValueSx, color: '#f59e0b', m: 0 }}>
                                            {stats.todayCheckOuts}
                                        </Typography>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>

                        {/* Today Revenue */}
                        <Card
                            sx={{
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                bgcolor: 'background.paper',
                                borderRadius: 2,
                                border: 'none',
                                boxShadow: 'none',
                                transition: 'all 0.2s',
                                '&:hover': {
                                    bgcolor: (theme) =>
                                        theme.palette.mode === 'dark'
                                            ? 'rgba(255, 255, 255, 0.05)'
                                            : '#FAFBFD',
                                    transform: 'translateY(-2px)',
                                    boxShadow: (theme) =>
                                        theme.palette.mode === 'dark'
                                            ? '0 4px 12px rgba(0, 0, 0, 0.3)'
                                            : '0 4px 12px rgba(0, 0, 0, 0.08)',
                                }
                            }}
                        >
                            <CardContent
                                sx={{
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    minHeight: 0,
                                    p: { xs: 1.25, md: 2.5 },
                                    '&:last-child': {
                                        pb: { xs: 1.25, md: 2.5 },
                                    },
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 1.5 }, width: '100%' }}>
                                    <Box
                                        sx={{
                                            width: { xs: 36, sm: 40 },
                                            height: { xs: 36, sm: 40 },
                                            borderRadius: 1.5,
                                            bgcolor: alpha('#3b82f6', 0.1),
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <MoneyIcon sx={{ color: '#3b82f6', fontSize: { xs: 19, sm: 22 } }} />
                                    </Box>
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography variant="body2" color="text.secondary" sx={statLabelSx}>
                                            รายได้วันนี้
                                        </Typography>
                                        <Typography
                                            component="p"
                                            sx={{
                                                ...statValueSx,
                                                color: '#3b82f6',
                                                m: 0,
                                                wordBreak: 'break-word',
                                            }}
                                        >
                                            {formatCurrency(stats.todayRevenue)}
                                        </Typography>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>

                        {/* Total Rooms */}
                        <Card
                            sx={{
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                bgcolor: 'background.paper',
                                borderRadius: 2,
                                border: 'none',
                                boxShadow: 'none',
                                transition: 'all 0.2s',
                                '&:hover': {
                                    bgcolor: (theme) =>
                                        theme.palette.mode === 'dark'
                                            ? 'rgba(255, 255, 255, 0.05)'
                                            : '#FAFBFD',
                                    transform: 'translateY(-2px)',
                                    boxShadow: (theme) =>
                                        theme.palette.mode === 'dark'
                                            ? '0 4px 12px rgba(0, 0, 0, 0.3)'
                                            : '0 4px 12px rgba(0, 0, 0, 0.08)',
                                }
                            }}
                        >
                            <CardContent
                                sx={{
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    minHeight: 0,
                                    p: { xs: 1.25, md: 2.5 },
                                    '&:last-child': {
                                        pb: { xs: 1.25, md: 2.5 },
                                    },
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 1.5 }, width: '100%' }}>
                                    <Box
                                        sx={{
                                            width: { xs: 36, sm: 40 },
                                            height: { xs: 36, sm: 40 },
                                            borderRadius: 1.5,
                                            bgcolor: alpha('#6b7280', 0.1),
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <HotelIcon sx={{ color: '#6b7280', fontSize: { xs: 19, sm: 22 } }} />
                                    </Box>
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography variant="body2" color="text.secondary" sx={statLabelSx}>
                                            ห้องทั้งหมด
                                        </Typography>
                                        <Typography component="p" sx={{ ...statValueSx, color: '#6b7280', m: 0 }}>
                                            {roomStats.total}
                                        </Typography>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Box>

                    {/* Main Card: Controls + Grid */}
                    <Card sx={{ mb: { xs: 2.5, md: 3 }, borderRadius: 2, border: 'none', boxShadow: 'none', bgcolor: 'background.paper' }}>
                        <CardContent sx={{ p: { xs: 1.25, md: 2.5 }, position: 'relative' }}>
                            {/* Controls */}
                            <Box sx={{ mb: { xs: 1.25, md: 1 } }}>
                                <Grid container spacing={{ xs: 1.25, md: 1 }} alignItems="center">
                                    {/* Search */}
                                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                        <TextField
                                            fullWidth
                                            placeholder="ค้นหาห้อง"
                                            value={searchQuery}
                                            onChange={handleSearchChange}
                                            InputProps={{
                                                startAdornment: (
                                                    <InputAdornment position="start">
                                                        <SearchIcon sx={{ color: 'text.secondary' }} />
                                                    </InputAdornment>
                                                )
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
                                                onChange={(e) => onSetRoomTypeFilter(e.target.value)}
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

                                    {/* Grid Size — มือถือ: รีเฟรชเป็นไอคอนข้าง toggle; จอใหญ่: ปุ่มรีเฟรชแยกคอลัมน์เหมือนเดิม */}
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
                                                    sx={{ whiteSpace: 'nowrap', flexShrink: 0, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
                                                >
                                                    ขนาดการแสดง:
                                                </Typography>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flex: '1 1 auto', minWidth: 0 }}>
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
                                                                    bgcolor: (t) => t.palette.mode === 'dark'
                                                                        ? alpha(t.palette.primary.main, 0.2)
                                                                        : alpha(t.palette.primary.main, 0.08),
                                                                    color: 'primary.main',
                                                                    borderColor: 'primary.main',
                                                                    '&:hover': {
                                                                        bgcolor: (t) => t.palette.mode === 'dark'
                                                                            ? alpha(t.palette.primary.main, 0.25)
                                                                            : alpha(t.palette.primary.main, 0.12),
                                                                    }
                                                                },
                                                                '&:hover': { bgcolor: 'action.hover' }
                                                            }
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
                                                                    bgcolor: (t) => t.palette.mode === 'dark'
                                                                        ? alpha(t.palette.primary.main, 0.2)
                                                                        : alpha(t.palette.primary.main, 0.08),
                                                                    color: 'primary.main',
                                                                    borderColor: 'primary.main',
                                                                    '&:hover': {
                                                                        bgcolor: (t) => t.palette.mode === 'dark'
                                                                            ? alpha(t.palette.primary.main, 0.25)
                                                                            : alpha(t.palette.primary.main, 0.12),
                                                                    }
                                                                },
                                                                '&:hover': { bgcolor: 'action.hover' }
                                                            }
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
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: { xs: 1.5, md: 1.25 }, flexWrap: 'wrap', gap: { xs: 1.25, md: 1 } }}>
                                <Typography variant="body2" color="text.secondary">
                                    แสดงผล {filteredRooms.length} ห้อง จากทั้งหมด {roomStats.total} ห้อง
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
        </Box>
    );
});

export default DashboardView;
