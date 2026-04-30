import React, { useState, useCallback, useEffect } from 'react';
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
    IconButton,
    InputAdornment,
    Chip,
    Autocomplete,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Search as SearchIcon,
} from '@mui/icons-material';
import type {
    DamageItemMasterResponseDto,
    CreateDamageItemMasterDto,
    UpdateDamageItemMasterDto,
    DamageItemMasterPageOptionsDto,
    PageDto,
    ProductResponseDto,
    PageOptionsDto
} from '@hms/shared';
import DialogConfirm from '@/components/DialogConfirm';
import { pageSubtitleSx } from '@/constants/pageTypography';
import { tokenStorage } from '@/utils/tokenStorage';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

interface DamageItemsViewProps {
    onRefresh: () => void;
    onFetchData: (params: Omit<DamageItemMasterPageOptionsDto, 'skip'> & Record<string, unknown>) => Promise<PageDto<DamageItemMasterResponseDto>>;
    onFetchProducts: () => Promise<ProductResponseDto[]>;
    onCreate: (data: CreateDamageItemMasterDto) => Promise<DamageItemMasterResponseDto>;
    onUpdate: (id: string, data: UpdateDamageItemMasterDto) => Promise<DamageItemMasterResponseDto>;
    onDelete: (id: string) => Promise<void>;
    refreshTrigger?: number;
}

const DamageItemsView: React.FC<DamageItemsViewProps> = ({
    onRefresh,
    onFetchData,
    onFetchProducts,
    onCreate,
    onUpdate,
    onDelete,
    refreshTrigger = 0,
}) => {
    const [openDialog, setOpenDialog] = useState(false);
    const [openSaveConfirm, setOpenSaveConfirm] = useState(false);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [editingItem, setEditingItem] = useState<DamageItemMasterResponseDto | null>(null);
    const [deletingItem, setDeletingItem] = useState<DamageItemMasterResponseDto | null>(null);
    const [priceInput, setPriceInput] = useState<string>('');
    const [formData, setFormData] = useState<{
        code: string;
        name: string;
        defaultChargePrice: number;
        productId?: string;
    }>({
        code: '',
        name: '',
        defaultChargePrice: 0,
        productId: undefined,
    });
    const userData = tokenStorage.getUser();

    // Product options for linking
    const [productOptions, setProductOptions] = useState<ProductResponseDto[]>([]);
    const [selectedProduct, setSelectedProduct] = useState<ProductResponseDto | null>(null);

    // Search state
    const [searchCode, setSearchCode] = useState('');
    const [searchName, setSearchName] = useState('');

    // Active filters
    const [activeFilters, setActiveFilters] = useState({
        code: '',
        name: '',
    });

    // Load products for dropdown
    useEffect(() => {
        const loadProducts = async () => {
            try {
                const products = await onFetchProducts();
                setProductOptions(products);
            } catch (error) {
                console.error('Failed to load products:', error);
            }
        };
        loadProducts();
    }, [onFetchProducts]);

    const handleSearch = () => {
        setActiveFilters({
            code: searchCode,
            name: searchName,
        });
    };

    const fetchData = useCallback(async (pageOptions: PageOptionsDto): Promise<PageDto<DamageItemMasterResponseDto>> => {
        return onFetchData({
            ...pageOptions,
            isAll: false,
            code: activeFilters.code || undefined,
            name: activeFilters.name || undefined,
        } as Omit<DamageItemMasterPageOptionsDto, 'skip'> & Record<string, unknown>);
    }, [activeFilters, onFetchData]);

    const handleOpenDialog = (item?: DamageItemMasterResponseDto) => {
        if (item) {
            setEditingItem(item);
            setPriceInput(item.defaultChargePrice.toString());

            // Find linked product
            const linkedProduct = productOptions.find(p => p.id === item.productId) || null;
            setSelectedProduct(linkedProduct);

            setFormData({
                code: item.code,
                name: item.name,
                defaultChargePrice: item.defaultChargePrice,
                productId: item.productId,
            });
        } else {
            setEditingItem(null);
            setPriceInput('');
            setSelectedProduct(null);
            setFormData({
                code: '',
                name: '',
                defaultChargePrice: 0,
                productId: undefined,
            });
        }
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setEditingItem(null);
        setOpenSaveConfirm(false);
    };

    const handleOpenSaveConfirm = () => {
        if (!formData.name || formData.defaultChargePrice <= 0) {
            return;
        }
        setOpenSaveConfirm(true);
    };

    const handleSave = async () => {
        try {
            const payload = {
                ...formData,
                productId: selectedProduct?.id, // Ensure productId comes from selected option
            };

            if (editingItem) {
                await onUpdate(editingItem.id, payload);
            } else {
                await onCreate({
                    ...payload,
                    hotelId: userData?.hotelId || '',
                });
            }
            handleCloseDialog();
            onRefresh();
        } catch (error) {
            console.error('Failed to save damage item:', error);
        }
    };

    const handleOpenDeleteDialog = (item: DamageItemMasterResponseDto) => {
        setDeletingItem(item);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (deletingItem) {
            try {
                await onDelete(deletingItem.id);
                setOpenDeleteDialog(false);
                setDeletingItem(null);
                onRefresh();
            } catch (error) {
                console.error('Failed to delete damage item:', error);
            }
        }
    };

    const columns: TableColumn<DamageItemMasterResponseDto>[] = [
        {
            id: 'code',
            label: 'รหัส',
            minWidth: 100,
            render: (row) => (
                <Typography variant="body2" fontWeight="medium">
                    {row.code}
                </Typography>
            ),
        },
        {
            id: 'name',
            label: 'ชื่อรายการ',
            minWidth: 200,
            render: (row) => (
                <Typography variant="body2">
                    {row.name}
                </Typography>
            ),
        },
        {
            id: 'productId',
            label: 'สินค้าอ้างอิง',
            minWidth: 150,
            render: (row) => {
                const product = productOptions.find(p => p.id === row.productId);
                return product ? (
                    <Chip
                        label={`อ้างอิง: ${product.name}`}
                        color="primary"
                        size="small"
                        variant="outlined"
                    />
                ) : (
                    <Chip
                        label="ไม่มีสินค้าอ้างอิง"
                        color="default"
                        size="small"
                        variant="outlined"
                    />
                );
            },
        },
        {
            id: 'defaultChargePrice',
            label: 'ค่าชดเชยเริ่มต้น',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2" fontWeight="bold" color="primary">
                    ฿{Number(row.defaultChargePrice).toLocaleString()}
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
                        จัดการรายการความเสียหาย
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        จัดการรายการของที่อาจได้รับความเสียหาย และค่าชดเชยเริ่มต้น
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
                                placeholder="ค้นหาด้วยชื่อ..."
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
                        <Grid2
                            size={{ xs: 12, sm: 12, md: 6 }}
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
                    {editingItem ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่'}
                </DialogTitle>
                <DialogContent>
                    <Grid2 container spacing={3} sx={{ mt: 1 }}>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="รหัสรายการ (ไม่ระบุจะสร้างอัตโนมัติ)"
                                value={formData.code}
                                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                fullWidth
                                placeholder="เช่น DMG-001 (หรือเว้นว่างให้ระบบสร้างให้)"
                                helperText="ไม่ระบุจะสร้างเป็น DMG-XXX อัตโนมัติ"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="ชื่อรายการ"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                fullWidth
                                required
                                placeholder="เช่น ผ้าปูที่นอน"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                type="text"
                                label="ค่าชดเชยเริ่มต้น (บาท)"
                                value={priceInput}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                        setPriceInput(value);
                                        setFormData({
                                            ...formData,
                                            defaultChargePrice: value === '' ? 0 : Number(value),
                                        });
                                    }
                                }}
                                fullWidth
                                required
                                placeholder="0"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <Autocomplete
                                options={productOptions}
                                getOptionLabel={(option) => `${option.name} (${option.code})`}
                                value={selectedProduct}
                                onChange={(_, newValue) => {
                                    setSelectedProduct(newValue);
                                    setFormData({ ...formData, productId: newValue?.id });
                                }}
                                renderInput={(params) => (
                                    <TextField
                                        {...params}
                                        label="สินค้าอ้างอิง (Reference Product)"
                                        placeholder="เลือกสินค้า..."
                                        helperText="เลือกสินค้าเพื่ออ้างอิงข้อมูล (การตัดสต็อกจะขึ้นอยู่กับการตั้งค่าของสินค้านั้นๆ)"
                                    />
                                )}
                                renderOption={(props, option) => (
                                    <li {...props}>
                                        <Box>
                                            <Typography variant="body2">{option.name}</Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {option.code}
                                            </Typography>
                                        </Box>
                                    </li>
                                )}
                            />
                        </Grid2>
                    </Grid2>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>ยกเลิก</Button>
                    <Button
                        onClick={handleOpenSaveConfirm}
                        variant="contained"
                        disabled={!formData.name || formData.defaultChargePrice <= 0}
                    >
                        {editingItem ? 'อัปเดต' : 'สร้าง'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Save Confirmation Dialog */}
            <DialogConfirm
                open={openSaveConfirm}
                action={editingItem ? "edit" : "create"}
                title={editingItem ? "แก้ไขรายการ" : "เพิ่มรายการ"}
                message={editingItem ? `คุณต้องการแก้ไขข้อมูล "${formData.name}" หรือไม่?` : `คุณต้องการเพิ่ม "${formData.name}" หรือไม่?`}
                onClose={() => setOpenSaveConfirm(false)}
                onSubmit={handleSave}
            />

            {/* Delete Confirmation Dialog */}
            <DialogConfirm
                open={openDeleteDialog}
                action="delete"
                title="ลบรายการ"
                message={`คุณแน่ใจหรือไม่ที่จะลบ "${deletingItem?.name}"?`}
                onClose={() => {
                    setOpenDeleteDialog(false);
                    setDeletingItem(null);
                }}
                onSubmit={handleConfirmDelete}
            />
        </Box>
    );
};

export default DamageItemsView;
