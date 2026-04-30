import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    MenuItem,
    Grid2,
    Typography,
    Box,
    CircularProgress
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { ProductResponseDto, StockMovementType, StockMovementReason, AdjustStockDto } from '@hms/shared';

interface AdjustStockDialogProps {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
    product: ProductResponseDto | null;
    onSubmit: (data: AdjustStockDto) => Promise<void>;
}

const AdjustStockDialog: React.FC<AdjustStockDialogProps> = ({ open, onClose, onSuccess, product, onSubmit }) => {
    const { enqueueSnackbar } = useSnackbar();
    const [loading, setLoading] = useState(false);
    const [type, setType] = useState<StockMovementType>(StockMovementType.IN);
    const [reason, setReason] = useState<StockMovementReason>(StockMovementReason.PURCHASE);
    const [quantity, setQuantity] = useState<string>('');
    const [notes, setNotes] = useState('');

    const handleTypeChange = (newType: StockMovementType) => {
        setType(newType);
        if (newType === StockMovementType.IN) {
            setReason(StockMovementReason.PURCHASE);
        } else {
            setReason(StockMovementReason.USAGE);
        }
    };

    const getReasonOptions = () => {
        if (type === StockMovementType.IN) {
            return [
                { value: StockMovementReason.PURCHASE, label: 'ซื้อเข้า' },
                { value: StockMovementReason.RETURN, label: 'รับคืน' },
                { value: StockMovementReason.OTHER, label: 'อื่นๆ' },
            ];
        }
        if (type === StockMovementType.OUT) {
            return [
                { value: StockMovementReason.SALE, label: 'ขายออก' },
                { value: StockMovementReason.USAGE, label: 'เบิกใช้ภายใน' },
                { value: StockMovementReason.DAMAGED, label: 'ชำรุด/แตกหัก' },
                { value: StockMovementReason.EXPIRED, label: 'หมดอายุ' },
                { value: StockMovementReason.OTHER, label: 'อื่นๆ' },
            ];
        }
        return [];
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!product) return;

        const qty = parseInt(quantity);
        if (isNaN(qty) || qty <= 0) {
            enqueueSnackbar('กรุณาระบุจำนวนที่ถูกต้อง (ต้องมากกว่า 0)', { variant: 'error' });
            return;
        }

        try {
            setLoading(true);
            await onSubmit({
                productId: product.id,
                type,
                reason,
                quantity: qty, // Backend handles sign based on type
                notes
            });
            onSuccess();
            handleClose();
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setType(StockMovementType.IN);
        setReason(StockMovementReason.PURCHASE);
        setQuantity('');
        setNotes('');
        onClose();
    };

    if (!product) return null;

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <form onSubmit={handleSubmit}>
                <DialogTitle>ปรับปรุงสต็อก: {product.name}</DialogTitle>
                <DialogContent>
                    <Box sx={{ mt: 2 }}>
                        <Grid2 container spacing={2}>
                            <Grid2 size={{ xs: 12 }}>
                                <Typography variant="body2" color="textSecondary" gutterBottom>
                                    จำนวนคงเหลือปัจจุบัน: <strong>{product.stockQuantity || 0}</strong>
                                </Typography>
                            </Grid2>
                            <Grid2 size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    select
                                    fullWidth
                                    label="ประเภทการปรับ"
                                    value={type}
                                    onChange={(e) => handleTypeChange(e.target.value as StockMovementType)}
                                    required
                                >
                                    <MenuItem value={StockMovementType.IN}>รับเข้า (เพิ่ม)</MenuItem>
                                    <MenuItem value={StockMovementType.OUT}>จ่ายออก (ลด)</MenuItem>
                                </TextField>
                            </Grid2>
                            <Grid2 size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    select
                                    fullWidth
                                    label="เหตุผล"
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value as StockMovementReason)}
                                    required
                                >
                                    {getReasonOptions().map((option) => (
                                        <MenuItem key={option.value} value={option.value}>
                                            {option.label}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid2>
                            <Grid2 size={{ xs: 12 }}>
                                <TextField
                                    fullWidth
                                    type="number"
                                    label="จำนวน"
                                    value={quantity}
                                    onChange={(e) => setQuantity(e.target.value)}
                                    required
                                    helperText="ใส่จำนวนเต็มบวก"
                                    InputProps={{ inputProps: { min: 1 } }}
                                />
                            </Grid2>
                            <Grid2 size={{ xs: 12 }}>
                                <TextField
                                    fullWidth
                                    multiline
                                    rows={3}
                                    label="หมายเหตุ"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                />
                            </Grid2>
                        </Grid2>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose} disabled={loading}>ยกเลิก</Button>
                    <Button
                        type="submit"
                        variant="contained"
                        disabled={loading}
                        startIcon={loading ? <CircularProgress size={20} /> : null}
                    >
                        บันทึก
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};

export default AdjustStockDialog;
