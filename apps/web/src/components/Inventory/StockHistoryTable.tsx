import React, { useState, useCallback } from 'react';
import { Box, Autocomplete, TextField, Chip, Typography, Grid2, MenuItem, Button } from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import { ProductResponseDto, PageDto, StockMovementDto, StockMovementType, StockMovementReason, StockMovementPageOptionsDto } from '@hms/shared';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import dayjs from 'dayjs';
import 'dayjs/locale/th';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { th } from 'date-fns/locale';
import { format, startOfMonth } from 'date-fns';

dayjs.locale('th');

const reasonMap: Record<string, string> = {
    [StockMovementReason.PURCHASE]: 'ซื้อเข้า',
    [StockMovementReason.SALE]: 'ขายออก',
    [StockMovementReason.USAGE]: 'เบิกใช้',
    [StockMovementReason.DAMAGED]: 'ชำรุด/เสียหาย',
    [StockMovementReason.EXPIRED]: 'หมดอายุ',
    [StockMovementReason.CORRECTION]: 'ปรับปรุงยอด',
    [StockMovementReason.RETURN]: 'รับคืน',
    [StockMovementReason.OTHER]: 'อื่นๆ'
};

interface StockHistoryTableProps {
    onFetchData: (pageOptions: Omit<StockMovementPageOptionsDto, 'skip'>) => Promise<PageDto<StockMovementDto>>;
    onFetchProducts: () => Promise<ProductResponseDto[]>;
}

const StockHistoryTable: React.FC<StockHistoryTableProps> = ({ onFetchData, onFetchProducts }) => {
    const [products, setProducts] = useState<ProductResponseDto[]>([]);
    const [selectedProduct, setSelectedProduct] = useState<ProductResponseDto | null>(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Filters
    const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
    const [endDate, setEndDate] = useState<Date | null>(new Date());
    const [filterType, setFilterType] = useState<StockMovementType | 'ALL'>('ALL');

    // Active filters (applied on search)
    const [activeFilters, setActiveFilters] = useState({
        startDate: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
        endDate: format(new Date(), 'yyyy-MM-dd'),
        type: 'ALL' as StockMovementType | 'ALL',
        productId: undefined as string | undefined
    });

    React.useEffect(() => {
        const fetchProducts = async () => {
            try {
                const data = await onFetchProducts();
                setProducts(data);
            } catch (error) {
                console.error('Failed to fetch products', error);
            }
        };
        fetchProducts();
    }, [onFetchProducts]);

    const handleSearch = () => {
        setActiveFilters({
            startDate: startDate ? format(startDate, 'yyyy-MM-dd') : '',
            endDate: endDate ? format(endDate, 'yyyy-MM-dd') : '',
            type: filterType,
            productId: selectedProduct?.id
        });
        setRefreshTrigger(prev => prev + 1);
    };

    const fetchData = useCallback(async (pageOptions: StockMovementPageOptionsDto): Promise<PageDto<StockMovementDto>> => {
        return await onFetchData({
            ...pageOptions,
            productId: activeFilters.productId,
            startDate: activeFilters.startDate || undefined,
            endDate: activeFilters.endDate || undefined,
            type: activeFilters.type !== 'ALL' ? activeFilters.type : undefined,
        });
    }, [activeFilters, onFetchData]);

    const columns: TableColumn<StockMovementDto>[] = [
        {
            id: 'createdAt',
            label: 'วันที่/เวลา',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2">
                    {dayjs(row.createdAt).format('DD/MM/YYYY HH:mm')}
                </Typography>
            )
        },
        {
            id: 'product',
            label: 'สินค้า',
            minWidth: 150,
            render: (row) => (
                <Box>
                    <Typography variant="body2" fontWeight="medium">
                        {row.product?.name || '-'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {row.product?.code || '-'}
                    </Typography>
                </Box>
            )
        },
        {
            id: 'type',
            label: 'ประเภท',
            minWidth: 100,
            align: 'center',
            render: (row) => {
                const type = row.type;
                let color: 'success' | 'error' | 'info' | 'default' = 'default';
                let label: string = type;

                if (type === StockMovementType.IN) {
                    color = 'success';
                    label = 'รับเข้า';
                }
                if (type === StockMovementType.OUT) {
                    color = 'error';
                    label = 'จ่ายออก';
                }
                if (type === StockMovementType.ADJUST) {
                    color = 'info';
                    label = 'ปรับปรุง';
                }

                return <Chip label={label} color={color} size="small" variant="outlined" />;
            }
        },
        {
            id: 'reason',
            label: 'เหตุผล',
            minWidth: 120,
            render: (row) => (
                <Typography variant="body2">
                    {reasonMap[row.reason] || row.reason}
                </Typography>
            )
        },
        {
            id: 'quantity',
            label: 'จำนวน',
            minWidth: 100,
            align: 'right',
            render: (row) => {
                const isNegative = row.type === StockMovementType.OUT || (row.type === StockMovementType.ADJUST && row.balanceAfter < row.balanceBefore);
                return (
                    <Typography variant="body2" fontWeight="bold" color={isNegative ? 'error.main' : 'success.main'}>
                        {isNegative ? '-' : '+'}{row.quantity}
                    </Typography>
                );
            }
        },
        {
            id: 'balanceAfter',
            label: 'คงเหลือ',
            minWidth: 100,
            align: 'right',
            render: (row) => (
                <Typography variant="body2" fontWeight="medium">
                    {row.balanceAfter}
                </Typography>
            )
        },
        {
            id: 'notes',
            label: 'หมายเหตุ',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2" color="text.secondary" noWrap title={row.notes}>
                    {row.notes || '-'}
                </Typography>
            )
        }
    ];

    return (
        <Box>
            <ServerTable
                columns={columns}
                fetchData={fetchData}
                refreshTrigger={refreshTrigger}
                filters={
                    <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                        <Grid2 container spacing={2} sx={{ mb: 3, alignItems: 'flex-end' }}>
                            <Grid2 size={{ xs: 12, md: 3 }}>
                                <Autocomplete
                                    options={products}
                                    getOptionLabel={(option) => `${option.name} (${option.code})`}
                                    value={selectedProduct}
                                    onChange={(_, newValue) => setSelectedProduct(newValue)}
                                    renderInput={(params) => (
                                        <TextField
                                            {...params}
                                            label="สินค้า (ทั้งหมด)"
                                            placeholder="ค้นหาสินค้า..."
                                            size="medium"
                                        />
                                    )}
                                    fullWidth
                                />
                            </Grid2>
                            <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
                                <DatePicker
                                    label="ตั้งแต่วันที่"
                                    value={startDate}
                                    onChange={(newValue) => setStartDate(newValue)}
                                    slotProps={{ textField: { fullWidth: true, size: 'medium' } }}
                                />
                            </Grid2>
                            <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
                                <DatePicker
                                    label="ถึงวันที่"
                                    value={endDate}
                                    onChange={(newValue) => setEndDate(newValue)}
                                    slotProps={{ textField: { fullWidth: true, size: 'medium' } }}
                                />
                            </Grid2>
                            <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
                                <TextField
                                    select
                                    label="ประเภท"
                                    value={filterType}
                                    onChange={(e) => {
                                        setFilterType(e.target.value as StockMovementType | 'ALL');
                                    }}
                                    fullWidth
                                    size="medium"
                                    SelectProps={{ displayEmpty: true }}
                                    InputLabelProps={{ shrink: true }}
                                >
                                    <MenuItem value="ALL">ทั้งหมด</MenuItem>
                                    <MenuItem value={StockMovementType.IN}>เพิ่ม (รับเข้า)</MenuItem>
                                    <MenuItem value={StockMovementType.OUT}>ลด (จ่ายออก)</MenuItem>
                                </TextField>
                            </Grid2>
                            <Grid2
                                size={{ xs: 12, sm: 12, md: 3 }}
                                sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}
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
                            </Grid2>
                        </Grid2>
                    </LocalizationProvider>
                }
            />
        </Box>
    );
};

export default StockHistoryTable;
