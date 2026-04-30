import React, { useState, useEffect, useCallback } from 'react';
import {
    Box,
    Typography,
    Button,
    Card,
    CardContent,
    Grid2 as Grid,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Chip,
    IconButton,
    Tooltip,
    alpha,
} from '@mui/material';
import {
    Add as AddIcon,
    Search as SearchIcon,
    Pending,
    CheckCircle,
    MeetingRoom,
    CalendarMonth,
    Cancel,
    PersonOff,
    Edit as EditIcon,
    EventBusy as NoShowIcon,
    Warning as WarningIcon,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { th } from 'date-fns/locale';
import { pageSubtitleSx } from '@/constants/pageTypography';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import type { ReservationResponseDto, ReservationPageOptionsDto, PageDto } from '@hms/shared';
import { ReservationStatus } from '@hms/shared';
import {
    getReservationStatusColor,
    getReservationStatusChipColor,
    getReservationStatusText,
} from '@/constants/FrontDesk/reservationStatus';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import dayjs from 'dayjs';

interface ReservationsViewProps {
    refreshTrigger?: number;
    onCreateReservation: () => void;
    onEditReservation: (reservation: ReservationResponseDto) => void;
    onViewReservation: (reservation: ReservationResponseDto) => void;
    onMarkNoShow: (id: string) => void;
    onFetchData: (pageOptions: ReservationPageOptionsDto) => Promise<PageDto<ReservationResponseDto>>;
    onFetchStats: (startDate?: string, endDate?: string) => Promise<{ pending: number; confirmed: number; checkedIn: number; checkedOut: number; cancelled: number; noShow: number; }>;
}

export const ReservationsView: React.FC<ReservationsViewProps> = ({
    refreshTrigger = 0,
    onCreateReservation,
    onEditReservation,
    onViewReservation,
    onMarkNoShow,
    onFetchData,
    onFetchStats,
}) => {
    const [stats, setStats] = useState({
        pending: 0,
        confirmed: 0,
        checkedIn: 0,
        checkedOut: 0,
        cancelled: 0,
        noShow: 0,
    });

    // Default dates: today (start of day) to today (end of day)
    const getDefaultStartDate = () => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    };
    const getDefaultEndDate = () => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    };

    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [startDate, setStartDate] = useState<Date | null>(getDefaultStartDate());
    const [endDate, setEndDate] = useState<Date | null>(getDefaultEndDate());

    // Active filters for the table
    const [activeFilters, setActiveFilters] = useState<{
        search: string;
        status: string;
        startDate: Date;
        endDate: Date;
    }>({
        search: '',
        status: 'all',
        startDate: getDefaultStartDate(),
        endDate: getDefaultEndDate(),
    });

    const fetchStats = useCallback(async () => {
        try {
            const data = await onFetchStats(
                activeFilters.startDate?.toISOString(),
                activeFilters.endDate?.toISOString()
            );
            setStats(data);
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        }
    }, [onFetchStats, activeFilters.startDate, activeFilters.endDate]);

    useEffect(() => {
        fetchStats();
    }, [fetchStats, refreshTrigger]);

    const handleSearch = () => {
        setActiveFilters({
            search: searchQuery,
            status: statusFilter,
            startDate: startDate || getDefaultStartDate(),
            endDate: endDate || getDefaultEndDate(),
        });
    };

    const fetchData = useCallback(async (pageOptions: ReservationPageOptionsDto): Promise<PageDto<ReservationResponseDto>> => {
        const params: Partial<ReservationPageOptionsDto> = {
            ...pageOptions,
            search: activeFilters.search || undefined,
            status: activeFilters.status !== 'all' ? activeFilters.status : undefined,
            startDate: activeFilters.startDate.toISOString(),
            endDate: activeFilters.endDate.toISOString(),
        };
        return await onFetchData(params as ReservationPageOptionsDto);
    }, [activeFilters, onFetchData]);

    const summaryCards = [
        { label: 'รอยืนยัน', value: stats.pending || 0, icon: Pending, color: '#f59e0b' },
        { label: 'ยืนยันแล้ว', value: stats.confirmed || 0, icon: CheckCircle, color: '#10b981' },
        { label: 'เช็คอินแล้ว', value: stats.checkedIn || 0, icon: MeetingRoom, color: '#3b82f6' },
        { label: 'เช็คเอาต์แล้ว', value: stats.checkedOut || 0, icon: CalendarMonth, color: '#6b7280' },
        { label: 'ยกเลิก', value: stats.cancelled || 0, icon: Cancel, color: '#ef4444' },
        { label: 'ไม่มาตามนัด', value: stats.noShow || 0, icon: PersonOff, color: '#dc2626' },
    ];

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

    const columns: TableColumn<ReservationResponseDto>[] = [
        {
            id: 'bookingNumber',
            label: 'เลขที่การจอง',
            render: (row) => (
                <Typography variant="body2" fontWeight="medium">
                    {row.bookingNumber}
                </Typography>
            ),
        },
        {
            id: 'guestName',
            label: 'ชื่อแขก',
            render: (row) => (
                <Typography variant="body2" fontWeight="medium">
                    {row.guest?.name || '-'}
                </Typography>
            ),
        },
        {
            id: 'room',
            label: 'ห้องพัก',
            render: (row) => (
                <Box>
                    <Typography variant="body2" fontWeight="medium">
                        {row.room?.number || '-'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {row.room?.roomType?.name || '-'}
                    </Typography>
                </Box>
            ),
        },
        {
            id: 'type',
            label: 'ประเภท',
            render: (row) => (
                <Chip
                    label={row.billingType === 'hourly' || row.billingType === 'temporary' ? 'ชั่วคราว' : 'ค้างคืน'}
                    size="small"
                    variant="outlined"
                    color={row.billingType === 'hourly' || row.billingType === 'temporary' ? 'secondary' : 'primary'}
                />
            ),
        },
        {
            id: 'checkin',
            label: 'เช็คอิน',
            render: (row) => (
                <Box>
                    <Typography variant="body2">
                    {dayjs(row.checkinTime).locale('th').format('DD MMM YYYY')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {dayjs(row.checkinTime).locale('th').format('HH:mm')} น.
                    </Typography>
                </Box>
            ),
        },
        {
            id: 'checkout',
            label: 'เช็คเอาต์',
            render: (row) => (
                <Box>
                    <Typography variant="body2">
                      {dayjs(row.checkoutTime).locale('th').format('DD MMM YYYY')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {dayjs(row.checkoutTime).locale('th').format('HH:mm')} น.
                    </Typography>
                </Box>
            ),
        },
        {
            id: 'duration',
            label: 'ระยะเวลา',
            render: (row) => {
                const nights = Math.ceil(
                    (new Date(row.departureDate).getTime() - new Date(row.arrivalDate).getTime()) /
                    (1000 * 60 * 60 * 24)
                );
                return (
                    <Typography variant="body2">
                        {row.billingType === 'temporary'
                            ? `${row.hours || 0} ชั่วโมง`
                            : `${nights} คืน`
                        }
                    </Typography>
                );
            },
        },
        {
            id: 'status',
            label: 'สถานะ',
            render: (row) => {
                const statusColor = getReservationStatusColor(row.status as ReservationStatus);
                const chipColor = getReservationStatusChipColor(row.status as ReservationStatus);

                // Check if reservation is overdue
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const arrivalDate = new Date(row.arrivalDate);
                arrivalDate.setHours(0, 0, 0, 0);
                const isOverdue = row.status === 'confirmed' && today > arrivalDate;

                return (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Chip
                            label={getReservationStatusText(row.status as ReservationStatus)}
                            size="small"
                            sx={{
                                bgcolor: chipColor,
                                color: statusColor,
                                fontWeight: 600,
                                textTransform: 'capitalize',
                            }}
                        />
                        {isOverdue && (
                            <Tooltip title="เกินวันเช็คอินแล้ว">
                                <WarningIcon fontSize="small" sx={{ color: 'warning.main' }} />
                            </Tooltip>
                        )}
                    </Box>
                );
            },
        },
        {
            id: 'actions',
            label: 'การจัดการ',
            align: 'center',
            render: (row) => {
                // Check if reservation is overdue
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const arrivalDate = new Date(row.arrivalDate);
                arrivalDate.setHours(0, 0, 0, 0);
                const isOverdue = row.status === 'confirmed' && today > arrivalDate;
                const isFinished = (row.status === 'checked_out' || row.status === 'cancelled' || row.status === 'no_show') ? true : false;

                return (
                    <Box>
                        {isFinished ?
                            <>
                                {<Tooltip title="ดูรายละเอียดการจอง">
                                    <VisibilityIcon fontSize="small"
                                        sx={{ color: '#42a5f5' }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onViewReservation(row);
                                        }}
                                    />
                                </Tooltip>}
                            </> : (
                                <>
                                    {<Tooltip title="อนุมัติการจอง">
                                        <IconButton size="small" onClick={(e) => {
                                            e.stopPropagation();
                                            onViewReservation(row);
                                        }}>
                                            <AssignmentTurnedInOutlinedIcon fontSize="small"
                                                sx={{ color: '#42a5f5' }}
                                            />
                                        </IconButton>
                                    </Tooltip>
                                    }
                                    {row.status !== 'confirmed' && <Tooltip title="แก้ไข">
                                        <IconButton size="small" onClick={(e) => {
                                            e.stopPropagation();
                                            onEditReservation(row);
                                        }}>
                                            <EditIcon fontSize="small"
                                                color="primary"
                                            />
                                        </IconButton>
                                    </Tooltip>}
                                    {isOverdue && (
                                        <Tooltip title="ทำเครื่องหมาย No-Show">
                                            <IconButton
                                                size="small"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onMarkNoShow(row.id);
                                                }}
                                                sx={{ color: 'warning.main' }}
                                            >
                                                <NoShowIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    )}
                                </>
                            )}
                    </Box>
                );
            },
        },
    ];

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
            <Box sx={{
                width: '100%',
                maxWidth: 'none',
                p: { xs: 1, md: 2 },
                bgcolor: 'background.default',
                minHeight: '100vh'
            }}>
                {/* Header */}
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        justifyContent: 'space-between',
                        alignItems: { xs: 'flex-start', sm: 'center' },
                        gap: { xs: 1.5, sm: 2 },
                        mb: { xs: 3, md: 4 },
                    }}
                >
                    <Box sx={{ minWidth: 0 }}>
                        <Typography
                            variant="h4"
                            component="h1"
                            gutterBottom
                            sx={{
                                fontWeight: 600,
                                mb: { xs: 0.75, md: 1 },
                                fontSize: { xs: '1.625rem', md: '2.125rem' },
                            }}
                        >
                            การจองห้องพัก
                        </Typography>
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={pageSubtitleSx}
                        >
                            จัดการการจองห้องพักและข้อมูลแขก
                        </Typography>
                    </Box>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={onCreateReservation}
                        sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                    >
                        สร้างการจอง
                    </Button>
                </Box>

                {/* Status Summary Cards — ใช้สไตล์เดียวกับหน้า Dashboard */}
                <Box
                    sx={{
                        mb: summaryGridGap,
                        display: 'grid',
                        gap: summaryGridGap,
                        alignItems: 'stretch',
                        gridTemplateColumns: {
                            xs: 'repeat(2, 1fr)',
                            sm: 'repeat(3, 1fr)',
                            md: 'repeat(6, 1fr)',
                        },
                    }}
                >
                    {summaryCards.map((card) => {
                        const IconComponent = card.icon;
                        return (
                            <Card
                                key={card.label}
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
                                    },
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
                                                bgcolor: alpha(card.color, 0.1),
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0,
                                            }}
                                        >
                                            <IconComponent sx={{ color: card.color, fontSize: { xs: 19, sm: 22 } }} />
                                        </Box>
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Typography variant="body2" color="text.secondary" sx={statLabelSx}>
                                                {card.label}
                                            </Typography>
                                            <Typography component="p" sx={{ ...statValueSx, color: card.color, m: 0 }}>
                                                {card.value}
                                            </Typography>
                                        </Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        );
                    })}
                </Box>

                <ServerTable
                    onRowClick={onViewReservation}
                    columns={columns}
                    fetchData={fetchData}
                    refreshTrigger={refreshTrigger}
                    filters={
                        <Grid container spacing={{ xs: 1, md: 2 }} sx={{ mb: { xs: 2, md: 3 }, alignItems: 'flex-end' }}>
                            <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                                    <DatePicker
                                        label="วันเริ่มต้น"
                                        value={startDate}
                                        onChange={setStartDate}
                                        format="dd/MM/yyyy"
                                        slotProps={{
                                            textField: {
                                                size: 'medium',
                                                fullWidth: true
                                            }
                                        }}
                                    />
                                </LocalizationProvider>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                                    <DatePicker
                                        label="วันสิ้นสุด"
                                        value={endDate}
                                        onChange={setEndDate}
                                        format="dd/MM/yyyy"
                                        slotProps={{
                                            textField: {
                                                size: 'medium',
                                                fullWidth: true
                                            }
                                        }}
                                    />
                                </LocalizationProvider>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <TextField
                                    placeholder="ค้นหาจากชื่อแขก, เบอร์โทร, หรือห้องพัก..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    size="medium"
                                    fullWidth
                                    InputProps={{
                                        startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1 }} />,
                                    }}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                                <FormControl size="medium" fullWidth>
                                    <InputLabel>กรองตามสถานะ</InputLabel>
                                    <Select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                        label="กรองตามสถานะ"
                                    >
                                        <MenuItem value="all">ทั้งหมด</MenuItem>
                                        <MenuItem value={ReservationStatus.PENDING}>รอยืนยัน</MenuItem>
                                        <MenuItem value={ReservationStatus.CONFIRMED}>ยืนยันแล้ว</MenuItem>
                                        <MenuItem value={ReservationStatus.CHECKED_IN}>เช็คอินแล้ว</MenuItem>
                                        <MenuItem value={ReservationStatus.CHECKED_OUT}>
                                            เช็คเอาต์แล้ว
                                        </MenuItem>
                                        <MenuItem value={ReservationStatus.CANCELLED}>ยกเลิก</MenuItem>
                                        <MenuItem value={ReservationStatus.NO_SHOW}>ไม่มาตามนัด</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid
                                size={{ xs: 12, sm: 12, md: 2 }}
                                sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}
                            >
                                <Button
                                    variant="contained"
                                    color="primary"
                                    onClick={handleSearch}
                                    sx={{
                                        minWidth: { xs: 0, md: 100 },
                                        width: { xs: '100%', md: 'auto' },
                                        alignSelf: 'flex-end',
                                    }}
                                >
                                    ค้นหา
                                </Button>
                            </Grid>
                        </Grid>
                    }
                />
            </Box>
        </LocalizationProvider>
    );
};
