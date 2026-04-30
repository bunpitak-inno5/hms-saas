import React, { useState, useCallback } from 'react';
import {
    Box,
    Button,
    Chip,
    Typography,
    TextField,
    MenuItem,
    Grid2,
    useMediaQuery,
    useTheme
} from '@mui/material';
import {
    Search as SearchIcon,
} from '@mui/icons-material';
import { format, startOfMonth } from 'date-fns';
import { th } from 'date-fns/locale';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { Transaction, TransactionType, TransactionCategory } from '@/features/Finance/Services/transactionService';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import { PageOptionsDto, PageDto, TransactionPageOptionsDto } from '@hms/shared';
import dayjs from 'dayjs';
import 'dayjs/locale/th';
import { cleanCellValue } from '@/utils/dataExport';

interface TransactionTableProps {
    refreshTrigger?: number;
    onRowClick?: (transaction: Transaction) => void;
    onFetchData: (params: TransactionPageOptionsDto) => Promise<PageDto<Transaction>>;
    startDate?: Date | null;
    endDate?: Date | null;
    hideFilters?: boolean;
    reportMode?: boolean;
    limit?: number;
    compact?: boolean;
}

const TransactionTable: React.FC<TransactionTableProps> = ({
    refreshTrigger: externalRefreshTrigger = 0,
    onRowClick,
    onFetchData,
    startDate: propStartDate,
    endDate: propEndDate,
    hideFilters = false,
    reportMode = false,
    limit,
    compact = false
}) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const formatDate = (date: Date) => format(date, 'yyyy-MM-dd');
    const normalizeStartOfDay = (date: Date) => {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        return d;
    };
    const normalizeEndOfDay = (date: Date) => {
        const d = new Date(date);
        d.setHours(23, 59, 59, 999);
        return d;
    };

    // Search state
    const [startDate, setStartDate] = useState<Date | null>(propStartDate || startOfMonth(new Date()));
    const [endDate, setEndDate] = useState<Date | null>(propEndDate || new Date());
    const [filterType, setFilterType] = useState('');
    const [localTypeFilter, setLocalTypeFilter] = useState('');

    // Update local dates when props change
    React.useEffect(() => {
        if (propStartDate !== undefined) setStartDate(propStartDate);
        if (propEndDate !== undefined) setEndDate(propEndDate);
    }, [propStartDate, propEndDate]);

    // Active filters
    const [activeFilters, setActiveFilters] = useState({
        startDate: formatDate(normalizeStartOfDay(propStartDate || startOfMonth(new Date()))),
        endDate: formatDate(normalizeEndOfDay(propEndDate || new Date())),
        type: '',
    });

    // If this table is controlled by parent date range (e.g. on revenue report page),
    // keep activeFilters in sync and refresh automatically.
    React.useEffect(() => {
        if (propStartDate === undefined && propEndDate === undefined) return;

        const nextStart = propStartDate ? formatDate(normalizeStartOfDay(propStartDate)) : activeFilters.startDate;
        const nextEnd = propEndDate ? formatDate(normalizeEndOfDay(propEndDate)) : activeFilters.endDate;

        if (nextStart !== activeFilters.startDate || nextEnd !== activeFilters.endDate) {
            setActiveFilters(prev => ({ ...prev, startDate: nextStart, endDate: nextEnd }));
            setRefreshTrigger(prev => prev + 1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [propStartDate, propEndDate, hideFilters]);

    const handleSearch = () => {
        setActiveFilters({
            startDate: startDate ? formatDate(normalizeStartOfDay(startDate)) : '',
            endDate: endDate ? formatDate(normalizeEndOfDay(endDate)) : '',
            type: filterType,
        });
        setRefreshTrigger(prev => prev + 1);
    };

    const fetchData = useCallback(async (pageOptions: PageOptionsDto): Promise<PageDto<Transaction>> => {
        // If limit is specified, override pagination
        const effectivePageOptions = limit ? { ...pageOptions, take: limit, page: 1 } : pageOptions;

        return await onFetchData({
            ...effectivePageOptions,
            startDate: activeFilters.startDate || undefined,
            endDate: activeFilters.endDate || undefined,
            type: !reportMode ? ((activeFilters.type as TransactionType) || undefined) : undefined,
            category: TransactionCategory.TRANSACTION
        } as TransactionPageOptionsDto);
    }, [activeFilters, onFetchData, limit, reportMode]);

    // Combine external and internal refresh triggers
    const combinedRefreshTrigger = externalRefreshTrigger + refreshTrigger;

    const getCategoryLabel = (category: TransactionCategory) => {
        const labels: Record<string, string> = {
            [TransactionCategory.ROOM_REVENUE]: 'ค่าห้องพัก',
            [TransactionCategory.PRODUCT_SALE]: 'ขายสินค้า',
            [TransactionCategory.SERVICE]: 'บริการ',
            [TransactionCategory.OTHER_INCOME]: 'รายรับอื่นๆ',
            [TransactionCategory.STOCK_PURCHASE]: 'จัดซื้อสินค้า',
            [TransactionCategory.UTILITY]: 'ค่าน้ำ/ค่าไฟ',
            [TransactionCategory.MAINTENANCE]: 'ค่าซ่อมบำรุง',
            [TransactionCategory.SALARY]: 'เงินเดือน',
            [TransactionCategory.OTHER_EXPENSE]: 'รายจ่ายอื่นๆ'
        };
        return labels[category] || category;
    };
    const columns: TableColumn<Transaction>[] = [
        {
            id: 'transactionDate',
            label: 'วันที่',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2">
                    {dayjs(row.transactionDate || row.createdAt).locale('th').format('DD MMM YYYY HH:mm')}
                </Typography>
            ),
        },
        {
            id: 'type',
            label: 'ประเภท',
            minWidth: 100,
            render: (row) => (
                <Chip
                    label={row.type === TransactionType.INCOME ? 'รายรับ' : 'รายจ่าย'}
                    color={row.type === TransactionType.INCOME ? 'success' : 'error'}
                    size="small"
                    variant="outlined"
                />
            ),
        },
        {
            id: 'category',
            label: 'หมวดหมู่',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2">
                    {getCategoryLabel(row.category)}
                </Typography>
            ),
        },
        {
            id: 'vendor',
            label: 'คู่ค้า',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2">
                    {row.vendor?.name || '-'}
                </Typography>
            ),
        },
        {
            id: 'details',
            label: 'รายละเอียด',
            minWidth: 200,
            render: (row) => (
                <Typography variant="body2">
                    {row.notes || '-'}
                </Typography>
            ),
        },
        {
            id: 'reference',
            label: 'ห้องพัก',
            minWidth: 120,
            render: (row) => (
                <Box>
                    {row.relatedRoom ? (
                        <Chip label={`ห้อง ${row.relatedRoom.number}`} size="small" />
                    ) : (
                        '-'
                    )}
                </Box>
            ),
        },
        {
            id: 'amount',
            label: 'จำนวนเงิน',
            minWidth: 120,
            align: 'right',
            render: (row) => (
                <Typography
                    fontWeight="bold"
                    color={row.type === TransactionType.INCOME ? 'success.main' : 'error.main'}
                >
                    {row.type === TransactionType.INCOME ? '+' : '-'}
                    {Number(row.amount).toLocaleString()}
                </Typography>
            ),
        },
    ];

    return (
        <ServerTable
            title="รายการธุรกรรม"
            columns={columns}
            fetchData={fetchData}
            refreshTrigger={combinedRefreshTrigger}
            onRowClick={onRowClick}
            hidePagination={!!limit}
            hideSearch={reportMode || !!limit}
            compact={compact}
            enableExport
            exportPlacement={reportMode ? 'header' : 'filters'}
            exportFileName="transactions"
            exportTitle=""
            headerActions={reportMode ? (
                <TextField
                    select
                    size={isMobile ? 'medium' : 'small'}
                    label="ประเภท"
                    value={localTypeFilter}
                    onChange={(e) => setLocalTypeFilter(e.target.value)}
                    SelectProps={{ displayEmpty: true }}
                    InputLabelProps={{ shrink: true }}
                    sx={{ minWidth: { xs: 140, sm: 160 } }}
                >
                    <MenuItem value="">ทั้งหมด</MenuItem>
                    <MenuItem value={TransactionType.INCOME}>รายรับ</MenuItem>
                    <MenuItem value={TransactionType.EXPENSE}>รายจ่าย</MenuItem>
                </TextField>
            ) : undefined}
            clientSideFilter={reportMode
                ? (row) => {
                    if (localTypeFilter && row.type !== localTypeFilter) return false;
                    return true;
                }
                : undefined}
            formatExportRow={(row) => ({
                'วันที่': cleanCellValue(dayjs(row.transactionDate || row.createdAt).locale('th').format('DD/MM/YYYY')),
                'ประเภท': cleanCellValue(row.type === TransactionType.INCOME ? 'รายรับ' : 'รายจ่าย'),
                'หมวดหมู่': cleanCellValue(getCategoryLabel(row.category)),
                'คู่ค้า': cleanCellValue(row.vendor?.name || '-'),
                'รายละเอียด': cleanCellValue(row.notes || '-'),
                'ห้องพัก': cleanCellValue(row.relatedRoom ? `ห้อง ${row.relatedRoom.number}` : '-'),
                'จำนวนเงิน': cleanCellValue(Number(row.amount)),
            })}
            filters={!hideFilters && !reportMode ? ({ exportButton }) => (
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                    <Grid2 container spacing={2} sx={{ mb: 3, alignItems: 'flex-end' }}>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <DatePicker
                                label="ตั้งแต่วันที่"
                                value={startDate}
                                onChange={(newValue) => setStartDate(newValue as Date | null)}
                                slotProps={{ textField: { fullWidth: true, size: 'medium' } }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <DatePicker
                                label="ถึงวันที่"
                                value={endDate}
                                onChange={(newValue) => setEndDate(newValue as Date | null)}
                                slotProps={{ textField: { fullWidth: true, size: 'medium' } }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <TextField
                                select
                                label="ประเภท"
                                fullWidth
                                size="medium"
                                value={filterType}
                                onChange={(e) => setFilterType(e.target.value)}
                                SelectProps={{ displayEmpty: true }}
                                InputLabelProps={{ shrink: true }}
                            >
                                <MenuItem value="">ทั้งหมด</MenuItem>
                                <MenuItem value={TransactionType.INCOME}>รายรับ</MenuItem>
                                <MenuItem value={TransactionType.EXPENSE}>รายจ่าย</MenuItem>
                            </TextField>
                        </Grid2>
                        <Grid2
                            size={{ xs: 12, sm: 12, md: 3 }}
                            sx={{
                                display: 'flex',
                                justifyContent: { xs: 'flex-start', md: 'flex-end' },
                                gap: 1,
                                flexWrap: 'wrap',
                                flexDirection: { xs: 'column', md: 'row' },
                                alignItems: { xs: 'stretch', md: 'center' },
                            }}
                        >
                            <Button
                                variant="contained"
                                startIcon={<SearchIcon />}
                                onClick={handleSearch}
                                sx={{
                                    minWidth: { xs: 0, md: 100 },
                                    width: { xs: '100%', md: 'auto' },
                                    alignSelf: 'flex-end',
                                }}
                            >
                                ค้นหา
                            </Button>
                            {exportButton}
                        </Grid2>
                    </Grid2>
                </LocalizationProvider>
            ) : undefined}
        />
    );
};

export default TransactionTable;
