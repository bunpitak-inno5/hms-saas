import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Box,
    Typography,
    InputAdornment,
    Tabs,
    Tab,
    Autocomplete,
    alpha,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import ordersService from '@/services/ordersService';
import { productsService } from '@/features/Settings/Services/productsService';
import type { ProductResponseDto } from '@hms/shared';

interface AddExtraChargeDialogProps {
    open: boolean;
    roomId: string;
    roomNumber: string;
    isCheckout?: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export default function AddExtraChargeDialog({
    open,
    roomId,
    roomNumber,
    isCheckout,
    onClose,
    onSuccess,
}: AddExtraChargeDialogProps) {
    const { enqueueSnackbar } = useSnackbar();
    const [mode, setMode] = useState<'product' | 'custom'>('product');

    // Product Mode State
    const [products, setProducts] = useState<ProductResponseDto[]>([]);
    const [selectedProduct, setSelectedProduct] = useState<ProductResponseDto | null>(null);
    const [quantity, setQuantity] = useState(1);

    // Custom Mode State
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');

    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>('');

    useEffect(() => {
        if (open) {
            loadProducts();
        }
    }, [open]);

    const loadProducts = async () => {
        try {
            // Fetch all products
            const response = await productsService.getAll({
                take: 1000,
                isAll: false
            });

            // Filter for Minibar and Service items only
            const filteredProducts = response.data.filter(p => p.type === 'Minibar' || p.type === 'Service');
            setProducts(filteredProducts);
        } catch (err) {
            console.error('Failed to load products:', err);
        }
    };

    const handleClose = () => {
        if (!loading) {
            resetForm();
            onClose();
        }
    };

    const resetForm = () => {
        setMode('product');
        setSelectedProduct(null);
        setQuantity(1);
        setDescription('');
        setAmount('');
        setNotes('');
        setError('');
    };

    const handleSubmit = async () => {
        // Validation
        if (mode === 'product') {
            if (!selectedProduct) {
                setError('กรุณาเลือกสินค้า');
                return;
            }
            if (quantity <= 0) {
                setError('จำนวนต้องมากกว่า 0');
                return;
            }
            if (selectedProduct.isStockItem && quantity > selectedProduct.stockQuantity) {
                setError(`สินค้าไม่พอ (คงเหลือ ${selectedProduct.stockQuantity} ชิ้น)`);
                return;
            }
        } else {
            if (!description.trim() || !amount || parseFloat(amount) <= 0) {
                setError('กรุณากรอกข้อมูลให้ครบถ้วนและจำนวนเงินต้องมากกว่า 0');
                return;
            }
        }

        setLoading(true);
        setError('');

        try {
            if (mode === 'product' && selectedProduct) {
                await ordersService.createOrder({
                    roomId,
                    isCheckout,
                    items: [{
                        productId: selectedProduct.id,
                        quantity: quantity,
                    }],
                    notes: notes.trim() || undefined,
                });
            } else {
                // Custom Mode -> Create Order with manual item
                await ordersService.createOrder({
                    roomId,
                    isCheckout,
                    items: [{
                        name: description.trim(),
                        price: parseFloat(amount),
                        quantity: 1,
                    }],
                    notes: notes.trim() || undefined,
                });
            }

            enqueueSnackbar('บันทึกรายการสั่งซื้อสำเร็จ', { variant: 'success' });
            resetForm();
            onSuccess();
        } catch (err) {
            console.error('Failed to create order:', err);
            enqueueSnackbar('เกิดข้อผิดพลาดในการบันทึก', { variant: 'error' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
                <DialogTitle>
                    เพิ่มรายการ - ห้อง {roomNumber}
                </DialogTitle>
                <DialogContent>
                    <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
                        <Tabs value={mode} onChange={(_, v) => setMode(v)} aria-label="add charge mode">
                            <Tab label="เลือกสินค้า" value="product" />
                            <Tab label="กำหนดเอง" value="custom" />
                        </Tabs>
                    </Box>

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                        {mode === 'product' ? (
                            <>
                                <Autocomplete
                                    options={products}
                                    getOptionLabel={(option) => `${option.name} (${option.price}฿)`}
                                    value={selectedProduct}
                                    onChange={(_, newValue) => setSelectedProduct(newValue)}
                                    renderOption={(props, option) => (
                                        <li {...props}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                                                <Typography variant="body1">
                                                    {option.name} ({option.price}฿)
                                                </Typography>
                                                {option.isStockItem && (
                                                    <Typography variant="body2" color={option.stockQuantity > 0 ? "success.main" : "error.main"}>
                                                        (คงเหลือ: {option.stockQuantity})
                                                    </Typography>
                                                )}
                                            </Box>
                                        </li>
                                    )}
                                    renderInput={(params) => (
                                        <TextField
                                            {...params}
                                            label="ค้นหาสินค้า"
                                            placeholder="พิมพ์ชื่อสินค้า..."
                                            fullWidth
                                        />
                                    )}
                                />
                                <TextField
                                    label="จำนวน"
                                    type="number"
                                    value={quantity}
                                    onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                                    fullWidth
                                    inputProps={{ min: 1 }}
                                />
                                {selectedProduct && (
                                    <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                            <Typography variant="body2" color="text.secondary">
                                                ราคาต่อหน่วย
                                            </Typography>
                                            <Typography variant="body2">
                                                ฿{selectedProduct.price.toLocaleString()}
                                            </Typography>
                                        </Box>

                                        {/* {selectedProduct.isStockItem && (
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                                <Typography variant="body2" color="text.secondary">
                                                    สินค้าคงเหลือ
                                                </Typography>
                                                <Typography variant="body2" color={selectedProduct.stockQuantity >= quantity ? "success.main" : "error.main"} fontWeight="bold">
                                                    {selectedProduct.stockQuantity} ชิ้น
                                                </Typography>
                                            </Box>
                                        )} */}

                                        <Box sx={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            pt: 1,
                                            borderTop: '1px dashed',
                                            borderColor: 'divider'
                                        }}>
                                            <Typography variant="body2" color="text.secondary">
                                                รวมเป็นเงิน
                                            </Typography>
                                            <Typography variant="h6" color="primary">
                                                ฿{(selectedProduct.price * quantity).toLocaleString()}
                                            </Typography>
                                        </Box>
                                    </Box>
                                )}
                            </>
                        ) : (
                            <>
                                <TextField
                                    label="รายการ"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="เช่น อาหารเช้า 2 ที่, ซักรีดเสื้อ 4 ตัว"
                                    fullWidth
                                    required
                                    helperText="ระบุรายละเอียดสินค้าหรือบริการ"
                                />

                                <TextField
                                    label="จำนวนเงิน"
                                    type="number"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    fullWidth
                                    required
                                    InputProps={{
                                        startAdornment: <InputAdornment position="start">฿</InputAdornment>,
                                    }}
                                    helperText="ระบุจำนวนเงินที่ต้องเรียกเก็บ"
                                    inputProps={{ min: 0, step: 0.01 }}
                                />
                            </>
                        )}

                        <TextField
                            label="หมายเหตุ (ไม่บังคับ)"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            fullWidth
                            multiline
                            rows={2}
                            placeholder="ข้อมูลเพิ่มเติม..."
                        />

                        {error && (
                            <Box sx={{
                                p: 2,
                                bgcolor: (theme) => alpha(theme.palette.error.main, theme.palette.mode === 'dark' ? 0.22 : 0.10),
                                borderRadius: 1,
                                border: '1px solid',
                                borderColor: (theme) => alpha(theme.palette.error.main, theme.palette.mode === 'dark' ? 0.45 : 0.30),
                            }}>
                                <Typography variant="body2" color="error.main">
                                    ❌ {error}
                                </Typography>
                            </Box>
                        )}
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose} disabled={loading}>
                        ยกเลิก
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        variant="contained"
                        disabled={loading}
                    >
                        {loading ? 'กำลังบันทึก...' : 'บันทึก'}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
