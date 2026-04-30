import React, { useState, useCallback } from 'react';
import {
    Box,
    Button,
    Chip,
    Typography,
    Grid2,
    IconButton,
    Tooltip
} from '@mui/material';
import {
    Search as SearchIcon,
    Print as PrintIcon,
    Cancel as CancelIcon,
    Restore as RestoreIcon,
} from '@mui/icons-material';
import { startOfMonth } from 'date-fns';
import { th } from 'date-fns/locale';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import { PageDto, BillingResponseDto, StayHistoryPageOptionsDto, BillingType } from '@hms/shared';
import dayjs from 'dayjs';
import 'dayjs/locale/th';
import { hotelsStore } from '@/stores/hotelsStore';
import { cleanCellValue } from '@/utils/dataExport';

interface StayHistoryTableProps {
    refreshTrigger?: number;
    onRowClick?: (billing: BillingResponseDto) => void;
    onFetchData: (params: StayHistoryPageOptionsDto) => Promise<PageDto<BillingResponseDto>>;
    onPrintBill: (billing: BillingResponseDto) => void;
    onCancelBilling?: (billing: BillingResponseDto) => Promise<void>;
    onRestoreBilling?: (billing: BillingResponseDto) => Promise<void>;
}

const StayHistoryTable: React.FC<StayHistoryTableProps> = ({
    refreshTrigger: externalRefreshTrigger = 0,
    onRowClick,
    onFetchData,
    onPrintBill,
    onCancelBilling,
    onRestoreBilling,
}) => {
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Search state (UI state - not yet applied)
    const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
    const [endDate, setEndDate] = useState<Date | null>(new Date());

    // Active filters (actually applied to query)
    const [activeStartDate, setActiveStartDate] = useState<Date | null>(startOfMonth(new Date()));
    const [activeEndDate, setActiveEndDate] = useState<Date | null>(new Date());


    const handleSearch = () => {
        setActiveStartDate(startDate);
        setActiveEndDate(endDate);
        setRefreshTrigger(prev => prev + 1);
    };

    const fetchData = useCallback(async (pageOptions: StayHistoryPageOptionsDto): Promise<PageDto<BillingResponseDto>> => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { skip, ...rest } = pageOptions as unknown as { skip?: number; } & StayHistoryPageOptionsDto;

        return await onFetchData({
            ...rest,
            startDate: activeStartDate ? dayjs(activeStartDate).format('YYYY-MM-DD') : undefined,
            endDate: activeEndDate ? dayjs(activeEndDate).format('YYYY-MM-DD') : undefined,
        } as StayHistoryPageOptionsDto);
    }, [onFetchData, activeStartDate, activeEndDate]);

    // Combine external and internal refresh triggers
    const combinedRefreshTrigger = externalRefreshTrigger + refreshTrigger;

    const columns: TableColumn<BillingResponseDto>[] = [
        {
            id: 'roomNumber',
            label: 'ห้องพัก',
            minWidth: 100,
            render: (row) => (
                <Chip 
                    label={`ห้อง ${row.roomNumber}`} 
                    size="small"
                    sx={{
                        textDecoration: row.isCancelled ? 'line-through' : 'none',
                        opacity: row.isCancelled ? 0.6 : 1,
                    }}
                />
            ),
        },
        {
            id: 'checkInDate',
            label: 'เช็คอิน',
            minWidth: 150,
            render: (row) => (
                <Box>
                    <Typography variant="body2">
                        {dayjs(row.checkInDate).locale('th').format('DD MMM YYYY')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {dayjs(row.checkInDate).format('HH:mm')} น.
                    </Typography>
                </Box>
            ),
        },
        {
            id: 'checkOutDate',
            label: 'เช็คเอาท์',
            minWidth: 150,
            render: (row) => (
                <Box>
                    <Typography variant="body2">
                        {dayjs(row.checkOutDate).locale('th').format('DD MMM YYYY')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {dayjs(row.checkOutDate).format('HH:mm')} น.
                    </Typography>
                </Box>
            ),
        },
        {
            id: 'duration',
            label: 'ระยะเวลา',
            minWidth: 100,
            render: (row) => {
                const start = dayjs(row.checkInDate);
                const end = dayjs(row.checkOutDate);

                if (row.billingType === BillingType.DAILY) {
                    // Try to calculate from billing details first to match receipt
                    const totalQuantity = row.details
                        .filter(d => d.type === 'room' && d.description.includes('คืน'))
                        .reduce((sum, d) => sum + d.quantity, 0);

                    if (totalQuantity > 0) {
                        return <Typography variant="body2">{totalQuantity} คืน</Typography>;
                    }

                    // Fallback: calculate nights based on date difference
                    // Use start of day to avoid time issues
                    const s = start.startOf('day');
                    const e = end.startOf('day');
                    const nights = e.diff(s, 'day');
                    return <Typography variant="body2">{Math.max(1, nights)} คืน</Typography>;
                } else {
                    // For hourly/temporary, calculate hours from billing details first
                    let totalHours = 0;

                    row.details.filter(c => c.type === 'room').forEach(c => {
                        // For temporary billing, the base charge (quantity 1) represents X hours (from hotel config)
                        if (row.billingType === BillingType.TEMPORARY && c.description.includes('ชั่วคราว')) {
                            const temporaryStayHours = hotelsStore.currentHotel?.temporaryStay || 3;
                            totalHours += (c.quantity * temporaryStayHours);
                        } else {
                            // Regular hourly charge or overstay (quantity = hours)
                            totalHours += c.quantity;
                        }
                    });

                    if (totalHours > 0) {
                        return <Typography variant="body2">{totalHours} ชั่วโมง</Typography>;
                    }

                    // Fallback: calculate hours
                    const hours = Math.ceil(end.diff(start, 'hour', true));
                    return <Typography variant="body2">{Math.max(1, hours)} ชั่วโมง</Typography>;
                }
            },
        },
        {
            id: 'guestName',
            label: 'ลูกค้า',
            minWidth: 150,
            render: (row) => (
                <Box>
                    <Typography 
                        variant="body2"
                        sx={{
                            textDecoration: row.isCancelled ? 'line-through' : 'none',
                            opacity: row.isCancelled ? 0.6 : 1,
                        }}
                    >
                        {row.guestName}
                    </Typography>
                    {row.guestPhone && (
                        <Typography 
                            variant="caption" 
                            color="text.secondary"
                            sx={{
                                textDecoration: row.isCancelled ? 'line-through' : 'none',
                                opacity: row.isCancelled ? 0.6 : 1,
                            }}
                        >
                            {row.guestPhone}
                        </Typography>
                    )}
                </Box>
            ),
        },
        {
            id: 'billingType',
            label: 'ประเภท',
            minWidth: 100,
            render: (row) => (
                <Chip
                    label={row.billingType === BillingType.DAILY ? 'รายวัน' : 'ชั่วคราว'}
                    color={row.billingType === BillingType.DAILY ? 'primary' : 'secondary'}
                    size="small"
                    variant="outlined"
                />
            ),
        },
        {
            id: 'totalAmount',
            label: 'ยอดรวม',
            minWidth: 120,
            align: 'right',
            render: (row) => (
                <Typography 
                    fontWeight="bold"
                    sx={{
                        textDecoration: row.isCancelled ? 'line-through' : 'none',
                        opacity: row.isCancelled ? 0.6 : 1,
                    }}
                >
                    ฿{Number(row.totalAmount - row.discount).toLocaleString()}
                </Typography>
            ),
        },
        {
            id: 'paymentStatus',
            label: 'สถานะ',
            minWidth: 100,
            render: (row) => (
                <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                    <Chip
                        label={row.paymentStatus === 'paid' ? 'ชำระแล้ว' : row.paymentStatus === 'pending' ? 'รอชำระ' : 'ชำระบางส่วน'}
                        color={row.paymentStatus === 'paid' ? 'success' : 'warning'}
                        size="small"
                        sx={{
                            textDecoration: row.isCancelled ? 'line-through' : 'none',
                            opacity: row.isCancelled ? 0.6 : 1,
                        }}
                    />
                    {row.isCancelled && (
                        <Chip
                            label="ยกเลิก"
                            color="error"
                            size="small"
                            variant="outlined"
                        />
                    )}
                </Box>
            ),
        },
        {
            id: 'actions',
            label: '',
            minWidth: 120,
            align: 'center',
            render: (row) => (
                <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                    <Tooltip title="พิมพ์ใบเสร็จ">
                        <IconButton
                            size="small"
                            onClick={(e) => {
                                e.stopPropagation();
                                onPrintBill(row);
                            }}
                        >
                            <PrintIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    {!row.isCancelled && onCancelBilling && (
                        <Tooltip title="ยกเลิกบิล">
                            <IconButton
                                size="small"
                                color="error"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onCancelBilling(row);
                                }}
                            >
                                <CancelIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                    {row.isCancelled && onRestoreBilling && (
                        <Tooltip title="เรียกคืนบิล">
                            <IconButton
                                size="small"
                                color="success"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onRestoreBilling(row);
                                }}
                            >
                                <RestoreIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                </Box>
            ),
        },
    ];

    return (
        <ServerTable
            columns={columns}
            fetchData={fetchData}
            refreshTrigger={combinedRefreshTrigger}
            onRowClick={onRowClick}
            enableExport
            exportPlacement="filters"
            exportFileName="stay-history"
            exportTitle="ประวัติการเข้าพัก"
            formatExportRow={(row) => ({
                'ห้องพัก': cleanCellValue(row.roomNumber),
                'เช็คอิน': cleanCellValue(dayjs(row.checkInDate).format('DD/MM/YYYY HH:mm')),
                'เช็คเอาท์': cleanCellValue(dayjs(row.checkOutDate).format('DD/MM/YYYY HH:mm')),
                'ลูกค้า': cleanCellValue(row.guestName),
                'เบอร์โทร': cleanCellValue(row.guestPhone || ''),
                'ประเภท': cleanCellValue(row.billingType === BillingType.DAILY ? 'รายวัน' : 'ชั่วคราว'),
                'ยอดรวม': cleanCellValue(Number(row.totalAmount - row.discount)),
                'สถานะ': cleanCellValue(row.paymentStatus),
            })}
            filters={({ exportButton }) => (
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                    <Grid2 container spacing={{ xs: 1, md: 2 }} sx={{ mb: { xs: 2, md: 3 }, alignItems: 'flex-end' }}>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <DatePicker
                                label="ตั้งแต่วันที่"
                                value={startDate}
                                onChange={(newValue) => setStartDate(newValue)}
                                slotProps={{ textField: { fullWidth: true, size: 'medium' } }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <DatePicker
                                label="ถึงวันที่"
                                value={endDate}
                                onChange={(newValue) => setEndDate(newValue)}
                                slotProps={{ textField: { fullWidth: true, size: 'medium' } }}
                            />
                        </Grid2>
                        <Grid2
                            size={{ xs: 12, sm: 12, md: 6 }}
                            sx={{
                                display: 'flex',
                                justifyContent: { xs: 'flex-start', md: 'flex-end' },
                                gap: 1,
                                flexWrap: 'wrap',
                                flexDirection: { xs: 'column', sm: 'row' },
                                alignItems: { xs: 'stretch', sm: 'center' },
                            }}
                        >
                            <Button
                                variant="contained"
                                startIcon={<SearchIcon />}
                                onClick={handleSearch}
                                sx={{
                                    minWidth: { xs: 0, md: 100 },
                                    width: { xs: '100%', sm: 'auto' },
                                    alignSelf: { xs: 'stretch', sm: 'auto' },
                                }}
                            >
                                ค้นหา
                            </Button>
                            {exportButton}
                        </Grid2>
                    </Grid2>
                </LocalizationProvider>
            )}
        />
    );
};

export default StayHistoryTable;
