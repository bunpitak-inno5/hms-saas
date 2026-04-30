import React, { useState, useEffect, useCallback } from 'react';
import {
    Box,
    Button,
    Typography,
    Card,
    CardContent,
    Tooltip,
    Grid2,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField,
    IconButton,
    Chip,
    alpha,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Pending,
    CheckCircle,
    Cancel,
    Search as SearchIcon,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { th } from 'date-fns/locale';
import type { RoomTransferResponseDto, RoomTransferPageOptionsDto, PageDto, PageOptionsDto } from '@hms/shared';
import { pageSubtitleSx } from '@/constants/pageTypography';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';

interface RoomTransfersViewProps {
    refreshTrigger?: number;
    onCreateClick: () => void;
    onViewTransfer: (transfer: RoomTransferResponseDto) => void;
    onEdit: (transfer: RoomTransferResponseDto) => void;
    onFetchData: (options: Omit<RoomTransferPageOptionsDto, 'skip'>) => Promise<PageDto<RoomTransferResponseDto>>;
    onFetchStats: (startDateIso?: string, endDateIso?: string) => Promise<{ pending: number; completed: number; rejected: number; }>;
}

const RoomTransfersView: React.FC<RoomTransfersViewProps> = ({
    refreshTrigger = 0,
    onCreateClick,
    onViewTransfer,
    onEdit,
    onFetchData,
    onFetchStats,
}) => {
    const [stats, setStats] = useState({ pending: 0, completed: 0, rejected: 0 });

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
    const [activeFilters, setActiveFilters] = useState({
        search: '',
        status: 'all',
        startDate: getDefaultStartDate(),
        endDate: getDefaultEndDate(),
    });

    const fetchStats = useCallback(async () => {
        try {
            const data = await onFetchStats(
                activeFilters.startDate?.toISOString(),
                activeFilters.endDate?.toISOString(),
            );
            setStats(data);
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        }
    }, [activeFilters.endDate, activeFilters.startDate, onFetchStats]);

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

    const fetchData = useCallback(async (pageOptions: PageOptionsDto): Promise<PageDto<RoomTransferResponseDto>> => {
        return onFetchData({
            ...pageOptions,
            search: activeFilters.search || undefined,
            status: activeFilters.status !== 'all' ? activeFilters.status : undefined,
            startDate: activeFilters.startDate?.toISOString(),
            endDate: activeFilters.endDate?.toISOString(),
        });
    }, [activeFilters, onFetchData]);

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return '#f59e0b';
            case 'completed': return '#10b981';
            case 'rejected': return '#ef4444';
            default: return '#757575';
        }
    };

    const getStatusBgColor = (status: string) => {
        switch (status) {
            case 'pending': return '#fef3c7';
            case 'completed': return '#d1fae5';
            case 'rejected': return '#fee2e2';
            default: return '#f3f4f6';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'pending': return 'รออนุมัติ';
            case 'completed': return 'เสร็จสิ้น';
            case 'rejected': return 'ปฏิเสธ';
            default: return status;
        }
    };

    const summaryCards = [
        { label: 'รออนุมัติ', value: stats.pending, icon: Pending, color: '#f59e0b' },
        { label: 'เสร็จสิ้น', value: stats.completed, icon: CheckCircle, color: '#10b981' },
        { label: 'ปฏิเสธ', value: stats.rejected, icon: Cancel, color: '#ef4444' },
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

    const columns: TableColumn<RoomTransferResponseDto>[] = [
        {
            id: 'fromRoom',
            label: 'จากห้อง',
            render: (row) => (
                <Box>
                    <Typography variant="body2" fontWeight="medium">
                        {row.fromRoom?.roomNumber || '-'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {row.fromRoom?.roomType?.name || '-'}
                    </Typography>
                </Box>
            ),
        },
        {
            id: 'toRoom',
            label: 'ไปห้อง',
            render: (row) => (
                <Box>
                    <Typography variant="body2" fontWeight="medium">
                        {row.toRoom?.roomNumber || '-'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {row.toRoom?.roomType?.name || '-'}
                    </Typography>
                </Box>
            ),
        },
        {
            id: 'guestName',
            label: 'ชื่อแขก',
            render: (row) => (
                <Box>
                    <Typography variant="body2" fontWeight="medium">
                        {row.guestName || '-'}
                    </Typography>
                    {row.guestPhone && (
                        <Typography variant="caption" color="text.secondary">
                            {row.guestPhone}
                        </Typography>
                    )}
                </Box>
            ),
        },
        {
            id: 'reason',
            label: 'เหตุผล',
            render: (row) => (
                <Tooltip title={row.reason || ''}>
                    <Typography
                        variant="body2"
                        sx={{
                            maxWidth: 200,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {row.reason || '-'}
                    </Typography>
                </Tooltip>
            ),
        },
        {
            id: 'status',
            label: 'สถานะ',
            render: (row) => (
                <Chip
                    label={getStatusLabel(row.status)}
                    size="small"
                    sx={{
                        bgcolor: getStatusBgColor(row.status),
                        color: getStatusColor(row.status),
                        fontWeight: 600,
                    }}
                />
            ),
        },
        {
            id: 'createdAt',
            label: 'วันที่สร้าง',
            render: (row) => (
                <Typography variant="body2">
                    {new Date(row.createdAt).toLocaleDateString('th-TH', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                    })}
                </Typography>
            ),
        },
        {
            id: 'actions',
            label: 'การจัดการ',
            align: 'center',
            render: (row) => {
                return (
                    <Box>
                        <Tooltip title={row.status !== 'completed' ? "อนุมัติการย้าย" : "ดูรายละเอียด"}>
                            <IconButton size="small" onClick={(e) => {
                                e.stopPropagation();
                                onViewTransfer(row);
                            }}>
                                {
                                    (row.status === 'completed' || row.status === 'rejected') ? <VisibilityIcon fontSize="small"
                                        sx={{ color: '#42a5f5' }} />
                                        : <AssignmentTurnedInOutlinedIcon fontSize="small"
                                            sx={{ color: '#42a5f5' }} />
                                }

                            </IconButton>
                        </Tooltip>
                        {row.status === 'pending' && (
                            <Tooltip title="แก้ไข">
                                <IconButton size="small" onClick={(e) => {
                                    e.stopPropagation();
                                    onEdit(row);
                                }}>
                                    <EditIcon fontSize="small" color="primary" />
                                </IconButton>
                            </Tooltip>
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
                            การย้ายห้อง
                        </Typography>
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={pageSubtitleSx}
                        >
                            จัดการคำขอย้ายห้องพักของแขก
                        </Typography>
                    </Box>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={onCreateClick}
                        sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                    >
                        สร้างคำขอย้ายห้อง
                    </Button>
                </Box>

                {/* Summary Cards — สไตล์เดียวกับหน้า Dashboard */}
                <Box
                    sx={{
                        mb: summaryGridGap,
                        display: 'grid',
                        gap: summaryGridGap,
                        alignItems: 'stretch',
                        gridTemplateColumns: {
                            xs: 'repeat(2, 1fr)',
                            sm: 'repeat(3, 1fr)',
                            md: 'repeat(3, 1fr)',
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
                    onRowClick={onViewTransfer}
                    columns={columns}
                    fetchData={fetchData}
                    refreshTrigger={refreshTrigger}
                    filters={
                        <Grid2 container spacing={{ xs: 1, md: 2 }} sx={{ mb: { xs: 2, md: 3 }, alignItems: 'flex-end' }}>
                            <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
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
                            </Grid2>
                            <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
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
                            </Grid2>
                            <Grid2 size={{ xs: 12, sm: 6, md: 4 }}>
                                <TextField
                                    placeholder="ค้นหาด้วยชื่อแขก, เลขห้อง..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    size="medium"
                                    fullWidth
                                    InputProps={{
                                        startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1 }} />,
                                    }}
                                />
                            </Grid2>
                            <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
                                <FormControl size="medium" fullWidth>
                                    <InputLabel>กรองตามสถานะ</InputLabel>
                                    <Select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                        label="กรองตามสถานะ"
                                    >
                                        <MenuItem value="all">ทั้งหมด</MenuItem>
                                        <MenuItem value="pending">รออนุมัติ</MenuItem>
                                        <MenuItem value="completed">เสร็จสิ้น</MenuItem>
                                        <MenuItem value="rejected">ปฏิเสธ</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid2>
                            <Grid2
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
                            </Grid2>
                        </Grid2>
                    }
                />
            </Box>
        </LocalizationProvider>
    );
};

export default RoomTransfersView;
