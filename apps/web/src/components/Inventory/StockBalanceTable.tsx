import React, { useState, useCallback } from 'react';
import { Box, Button, Chip, Typography, TextField, MenuItem, InputAdornment, Grid2 } from '@mui/material';
import {
    Edit as EditIcon,
    Search as SearchIcon,
} from '@mui/icons-material';
import { ProductResponseDto, ProductPageOptionsDto, PageDto, AdjustStockDto } from '@hms/shared';
import AdjustStockDialog from './AdjustStockDialog';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';

interface StockBalanceTableProps {
    onFetchData: (pageOptions: Omit<ProductPageOptionsDto, 'skip'>) => Promise<PageDto<ProductResponseDto>>;
    onAdjustStock: (data: AdjustStockDto) => Promise<void>;
}

const StockBalanceTable: React.FC<StockBalanceTableProps> = ({ onFetchData, onAdjustStock }) => {
    const [selectedProduct, setSelectedProduct] = useState<ProductResponseDto | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Search state
    const [searchCode, setSearchCode] = useState('');
    const [searchName, setSearchName] = useState('');
    const [searchType, setSearchType] = useState('');

    // Active filters
    const [activeFilters, setActiveFilters] = useState({
        code: '',
        name: '',
        type: '',
    });

    const productTypes = ['Minibar', 'Equipment', 'Service'];
    const typeLabels: Record<string, string> = {
        'Minibar': 'มินิบาร์',
        'Equipment': 'อุปกรณ์/ทรัพย์สิน',
        'Service': 'บริการ'
    };

    const handleSearch = () => {
        setActiveFilters({
            code: searchCode,
            name: searchName,
            type: searchType,
        });
        setRefreshTrigger(prev => prev + 1);
    };

    const fetchData = useCallback(async (pageOptions: ProductPageOptionsDto): Promise<PageDto<ProductResponseDto>> => {
        return await onFetchData({
            ...pageOptions,
            code: activeFilters.code || undefined,
            name: activeFilters.name || undefined,
            type: activeFilters.type || undefined,
        });
    }, [activeFilters, onFetchData]);

    const handleAdjustClick = (product: ProductResponseDto) => {
        setSelectedProduct(product);
        setDialogOpen(true);
    };

    const handleDialogSuccess = () => {
        setRefreshTrigger(prev => prev + 1);
    };

    const getCategoryColor = (type: string) => {
        switch (type) {
            case 'Minibar': return 'primary';
            case 'Equipment': return 'info';
            case 'Service': return 'warning';
            default: return 'default';
        }
    };

    const columns: TableColumn<ProductResponseDto>[] = [
        {
            id: 'code',
            label: 'รหัสสินค้า',
            minWidth: 100,
            render: (row) => (
                <Typography variant="body2" fontWeight="medium">
                    {row.code}
                </Typography>
            ),
        },
        {
            id: 'name',
            label: 'ชื่อสินค้า',
            minWidth: 200,
            render: (row) => (
                <Typography variant="body2">
                    {row.name}
                </Typography>
            ),
        },
        {
            id: 'type',
            label: 'ประเภท',
            minWidth: 120,
            render: (row) => (
                <Chip
                    label={typeLabels[row.type] || row.type}
                    color={getCategoryColor(row.type) as 'primary' | 'info' | 'warning' | 'default'}
                    size="small"
                    variant="outlined"
                />
            ),
        },
        {
            id: 'stockQuantity',
            label: 'คงเหลือ',
            minWidth: 120,
            render: (row) => {
                const qty = row.stockQuantity || 0;
                return (
                    <Chip
                        label={`${qty} ชิ้น`}
                        color={qty <= 0 ? 'error' : 'success'}
                        size="small"
                    />
                );
            },
        },
        {
            id: 'actions',
            label: 'การดำเนินการ',
            minWidth: 150,
            align: 'right',
            render: (row) => (
                <Button
                    variant="outlined"
                    size="small"
                    startIcon={<EditIcon />}
                    onClick={() => handleAdjustClick(row)}
                >
                    ปรับสต็อก
                </Button>
            ),
        },
    ];

    return (
        <Box>
            <ServerTable
                columns={columns}
                fetchData={fetchData}
                refreshTrigger={refreshTrigger}
                filters={
                    <Grid2 container spacing={2} sx={{ mb: 3, alignItems: 'flex-end' }}>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <TextField
                                fullWidth
                                size="medium"
                                placeholder="ค้นหาด้วยรหัส..."
                                value={searchCode}
                                onChange={(e) => setSearchCode(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon color="action" sx={{ mr: 1 }} />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <TextField
                                fullWidth
                                size="medium"
                                placeholder="ค้นหาด้วยชื่อสินค้า..."
                                value={searchName}
                                onChange={(e) => setSearchName(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon color="action" sx={{ mr: 1 }} />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <TextField
                                select
                                fullWidth
                                label="ประเภท"
                                size="medium"
                                value={searchType}
                                onChange={(e) => setSearchType(e.target.value)}
                                SelectProps={{ displayEmpty: true }}
                                InputLabelProps={{ shrink: true }}
                            >
                                <MenuItem value="">ทั้งหมด</MenuItem>
                                {productTypes.map((type) => (
                                    <MenuItem key={type} value={type}>
                                        {typeLabels[type]}
                                    </MenuItem>
                                ))}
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
                }
            />

            <AdjustStockDialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                onSuccess={handleDialogSuccess}
                product={selectedProduct}
                onSubmit={onAdjustStock}
            />
        </Box>
    );
};

export default StockBalanceTable;
