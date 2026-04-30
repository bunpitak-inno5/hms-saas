import React, { useState, useCallback } from 'react';
import {
    Box,
    Typography,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Grid2,
    Chip,
    IconButton,
    MenuItem,
    FormControlLabel,
    Switch,
    InputAdornment,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Search as SearchIcon,
} from '@mui/icons-material';
import type { ProductResponseDto, CreateProductDto, UpdateProductDto, ProductPageOptionsDto, PageDto, PageOptionsDto } from '@hms/shared';
import DialogConfirm from '@/components/DialogConfirm';
import { pageSubtitleSx } from '@/constants/pageTypography';
import { tokenStorage } from '@/utils/tokenStorage';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

interface ProductsViewProps {
    onRefresh: () => void;
    onFetchData: (params: Omit<ProductPageOptionsDto, 'skip'> & Record<string, unknown>) => Promise<PageDto<ProductResponseDto>>;
    onCreate: (data: CreateProductDto) => Promise<ProductResponseDto>;
    onUpdate: (id: string, data: UpdateProductDto) => Promise<ProductResponseDto>;
    onDelete: (id: string) => Promise<void>;
    refreshTrigger?: number;
}

const ProductsView: React.FC<ProductsViewProps> = ({
    onRefresh,
    onFetchData,
    onCreate,
    onUpdate,
    onDelete,
    refreshTrigger = 0,
}) => {
    const [openDialog, setOpenDialog] = useState(false);
    const [openSaveConfirm, setOpenSaveConfirm] = useState(false);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [editingProduct, setEditingProduct] = useState<ProductResponseDto | null>(null);
    const [deletingProduct, setDeletingProduct] = useState<ProductResponseDto | null>(null);
    const [priceInput, setPriceInput] = useState<string>('');
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        price: 0,
        type: 'Minibar',
        isStockItem: false,
        stockQuantity: 0,
    });
    const userData = tokenStorage.getUser();

    // Search state
    const [searchCode, setSearchCode] = useState('');
    const [searchName, setSearchName] = useState('');
    const [searchType, setSearchType] = useState('');
    const [searchStock, setSearchStock] = useState('');

    // Active filters
    const [activeFilters, setActiveFilters] = useState({
        code: '',
        name: '',
        type: '',
        stock: '',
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
            stock: searchStock,
        });
    };

    const fetchData = useCallback(async (pageOptions: PageOptionsDto): Promise<PageDto<ProductResponseDto>> => {
        return onFetchData({
            ...pageOptions,
            isAll: false,
            code: activeFilters.code || undefined,
            name: activeFilters.name || undefined,
            type: activeFilters.type || undefined,
            isStockItem: activeFilters.stock === 'true' ? true : activeFilters.stock === 'false' ? false : undefined,
            excludeType: 'Damage',
        } as Omit<ProductPageOptionsDto, 'skip'> & Record<string, unknown>);
    }, [activeFilters, onFetchData]);

    const handleOpenDialog = (product?: ProductResponseDto) => {
        if (product) {
            setEditingProduct(product);
            setPriceInput(product.price.toString());
            setFormData({
                code: product.code,
                name: product.name,
                price: product.price,
                type: product.type,
                isStockItem: product.isStockItem,
                stockQuantity: product.stockQuantity || 0,
            });
        } else {
            setEditingProduct(null);
            setPriceInput('');
            setFormData({
                code: '',
                name: '',
                price: 0,
                type: 'Minibar',
                isStockItem: false,
                stockQuantity: 0,
            });
        }
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setEditingProduct(null);
        setOpenSaveConfirm(false);
    };

    const handleOpenSaveConfirm = () => {
        if (!formData.name || formData.price <= 0) {
            return;
        }
        setOpenSaveConfirm(true);
    };

    const handleSave = async () => {
        try {
            if (editingProduct) {
                await onUpdate(editingProduct.id, formData);
            } else {
                await onCreate({
                    ...formData,
                    hotelId: userData?.hotelId || '',
                });
            }
            handleCloseDialog();
            onRefresh();
        } catch (error) {
            console.error('Failed to save product:', error);
        }
    };

    const handleOpenDeleteDialog = (product: ProductResponseDto) => {
        setDeletingProduct(product);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (deletingProduct) {
            try {
                await onDelete(deletingProduct.id);
                setOpenDeleteDialog(false);
                setDeletingProduct(null);
                onRefresh();
            } catch (error) {
                console.error('Failed to delete product:', error);
            }
        }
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
                    color={getCategoryColor(row.type) as 'primary' | 'info' | 'secondary' | 'warning' | 'default'}
                    size="small"
                />
            ),
        },
        {
            id: 'isStockItem',
            label: 'สต็อก',
            minWidth: 120,
            render: (row) => (
                row.isStockItem ? (
                    <Chip label="ตัดสต็อก" color="success" size="small" variant="outlined" />
                ) : (
                    <Chip label="ไม่ตัดสต็อก" color="default" size="small" variant="outlined" />
                )
            ),
        },
        // {
        //     id: 'stockQuantity',
        //     label: 'คงเหลือ',
        //     minWidth: 100,
        //     render: (row) => (
        //         row.isStockItem ? (
        //             <Typography variant="body2" fontWeight="medium">
        //                 {row.stockQuantity}
        //             </Typography>
        //         ) : (
        //             <Typography variant="body2" color="text.secondary">
        //                 -
        //             </Typography>
        //         )
        //     ),
        // },
        {
            id: 'price',
            label: 'ราคา',
            minWidth: 120,
            render: (row) => (
                <Typography variant="body2" fontWeight="bold">
                    ฿{row.price.toLocaleString()}
                </Typography>
            ),
        },
        {
            id: 'createdAt',
            label: 'วันที่สร้าง',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2" color="text.secondary">
                    {format(new Date(row.createdAt), 'dd MMM yyyy', { locale: th })}
                </Typography>
            ),
        },
        {
            id: 'actions',
            label: 'การดำเนินการ',
            minWidth: 100,
            align: 'right',
            render: (row) => (
                <Box>
                    <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(row)}
                        color="primary"
                    >
                        <EditIcon />
                    </IconButton>
                    <IconButton
                        size="small"
                        onClick={() => handleOpenDeleteDialog(row)}
                        color="error"
                    >
                        <DeleteIcon />
                    </IconButton>
                </Box>
            ),
        },
    ];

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
                    <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 'bold', mb: { xs: 0.75, md: 1 } }}>
                        จัดการสินค้า
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        จัดการข้อมูลสินค้าและราคา
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => handleOpenDialog()}
                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                >
                    เพิ่มรายการ
                </Button>
            </Box>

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
                        <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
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
                        <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
                            <TextField
                                select
                                fullWidth
                                label="สต็อก"
                                size="medium"
                                value={searchStock}
                                onChange={(e) => setSearchStock(e.target.value)}
                                SelectProps={{ displayEmpty: true }}
                                InputLabelProps={{ shrink: true }}
                            >
                                <MenuItem value="">ทั้งหมด</MenuItem>
                                <MenuItem value="true">ตัดสต็อก</MenuItem>
                                <MenuItem value="false">ไม่ตัดสต็อก</MenuItem>
                            </TextField>
                        </Grid2>
                        <Grid2
                            size={{ xs: 12, sm: 12, md: 2 }}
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

            {/* Add/Edit Dialog */}
            <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
                <DialogTitle>
                    {editingProduct ? 'แก้ไขสินค้า' : 'เพิ่มสินค้าใหม่'}
                </DialogTitle>
                <DialogContent>
                    <Grid2 container spacing={2} sx={{ mt: 1 }}>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="รหัสสินค้า (ไม่ระบุจะสร้างอัตโนมัติ)"
                                value={formData.code}
                                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                fullWidth
                                placeholder="เช่น COLA, SNACK-01 (หรือเว้นว่างให้ระบบสร้างให้)"
                                helperText="ไม่ระบุจะสร้างเป็น PROD-001 อัตโนมัติ"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="ชื่อสินค้า"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                fullWidth
                                required
                                placeholder="เช่น โคล่า, ชุดผ้าขนหนู"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                select
                                label="ประเภทสินค้า"
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                fullWidth
                                required
                            >
                                {productTypes.map((type) => (
                                    <MenuItem key={type} value={type}>
                                        {typeLabels[type]}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                type="text"
                                label="ราคา (บาท)"
                                value={priceInput}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    // อนุญาตให้พิมพ์เฉพาะตัวเลขและจุดทศนิยม หรือ empty string
                                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                        setPriceInput(value);
                                        setFormData({ ...formData, price: value === '' ? 0 : Number(value) });
                                    }
                                }}
                                fullWidth
                                required
                                placeholder="0"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }} sx={{ display: 'flex', alignItems: 'center' }}>
                            <FormControlLabel
                                control={
                                    <Switch
                                        checked={formData.isStockItem}
                                        onChange={(e) => setFormData({ ...formData, isStockItem: e.target.checked })}
                                    />
                                }
                                label="ตัดสต็อก"
                            />
                        </Grid2>
                        {/* {formData.isStockItem && (
                            <Grid2 size={{ xs: 12, md: 2 }}>
                                <TextField
                                    type="number"
                                    label="จำนวนสต็อก"
                                    value={formData.stockQuantity}
                                    onChange={(e) => setFormData({ ...formData, stockQuantity: Number(e.target.value) })}
                                    fullWidth
                                    placeholder="0"
                                />
                            </Grid2>
                        )} */}
                    </Grid2>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>ยกเลิก</Button>
                    <Button
                        onClick={handleOpenSaveConfirm}
                        variant="contained"
                        disabled={!formData.name || formData.price <= 0}
                    >
                        {editingProduct ? 'อัปเดต' : 'สร้าง'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Save Confirmation Dialog */}
            <DialogConfirm
                open={openSaveConfirm}
                action={editingProduct ? "edit" : "create"}
                title={editingProduct ? "แก้ไขสินค้า" : "เพิ่มสินค้า"}
                message={editingProduct ? `คุณต้องการแก้ไขข้อมูลสินค้า "${formData.name}" หรือไม่?` : `คุณต้องการเพิ่มสินค้า "${formData.name}" หรือไม่?`}
                onClose={() => setOpenSaveConfirm(false)}
                onSubmit={handleSave}
            />

            {/* Delete Confirmation Dialog */}
            <DialogConfirm
                open={openDeleteDialog}
                action="delete"
                title="ลบสินค้า"
                message={`คุณแน่ใจหรือไม่ที่จะลบสินค้า "${deletingProduct?.name}"?`}
                onClose={() => {
                    setOpenDeleteDialog(false);
                    setDeletingProduct(null);
                }}
                onSubmit={handleConfirmDelete}
            />
        </Box>
    );
};

export default ProductsView;
