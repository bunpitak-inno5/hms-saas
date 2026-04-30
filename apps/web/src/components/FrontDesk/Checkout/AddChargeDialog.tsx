import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Stack,
    Typography,
    Box,
    IconButton,
    InputAdornment,
    MenuItem,
    alpha,
} from '@mui/material';
import {
    Close as CloseIcon,
    Add as AddIcon,
} from '@mui/icons-material';

interface AddChargeDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: (charge: {
        type: 'other' | 'damage' | 'minibar';
        description: string;
        quantity: number;
        unitPrice: number;
    }) => void;
}

const chargeTypes = [
    { value: 'other', label: 'อื่นๆ' },
    { value: 'damage', label: 'ค่าเสียหาย' },
    { value: 'minibar', label: 'มินิบาร์' },
];

export const AddChargeDialog = ({ open, onClose, onConfirm }: AddChargeDialogProps) => {
    const [type, setType] = useState<'other' | 'damage' | 'minibar'>('other');
    const [description, setDescription] = useState('');
    const [quantity, setQuantity] = useState<number>(1);
    const [unitPrice, setUnitPrice] = useState<number>(0);

    // Reset form when dialog opens
    useEffect(() => {
        if (open) {
            setType('other');
            setDescription('');
            setQuantity(1);
            setUnitPrice(0);
        }
    }, [open]);

    const total = quantity * unitPrice;

    const isValid = description.trim() !== '' && quantity > 0 && unitPrice >= 0;

    const handleConfirm = () => {
        if (!isValid) return;

        onConfirm({
            type,
            description: description.trim(),
            quantity,
            unitPrice,
        });

        onClose();
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 2,
                },
            }}
        >
            <DialogTitle>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" fontWeight={600}>
                        เพิ่มรายการเรียกเก็บ
                    </Typography>
                    <IconButton onClick={onClose} size="small">
                        <CloseIcon />
                    </IconButton>
                </Box>
            </DialogTitle>

            <DialogContent dividers>
                <Stack spacing={3}>
                    {/* Type */}
                    <TextField
                        select
                        label="ประเภท"
                        value={type}
                        onChange={(e) => setType(e.target.value as 'other' | 'damage' | 'minibar')}
                        fullWidth
                    >
                        {chargeTypes.map((option) => (
                            <MenuItem key={option.value} value={option.value}>
                                {option.label}
                            </MenuItem>
                        ))}
                    </TextField>

                    {/* Description */}
                    <TextField
                        label="รายการ *"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        fullWidth
                        placeholder="ระบุรายการค่าใช้จ่าย"
                        autoFocus
                    />

                    {/* Quantity and Unit Price */}
                    <Box sx={{ display: 'flex', gap: 2 }}>
                        <TextField
                            label="จำนวน *"
                            type="number"
                            value={quantity}
                            onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                            inputProps={{ min: 1, step: 1 }}
                            sx={{ flex: 1 }}
                        />

                        <TextField
                            label="ราคาต่อหน่วย *"
                            type="number"
                            value={unitPrice}
                            onChange={(e) => setUnitPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                            inputProps={{ min: 0, step: 0.01 }}
                            InputProps={{
                                startAdornment: <InputAdornment position="start">฿</InputAdornment>,
                            }}
                            sx={{ flex: 1 }}
                        />
                    </Box>

                    {/* Total */}
                    <Box
                        sx={{
                            p: 2,
                            bgcolor: (theme) => alpha(
                                theme.palette.primary.main,
                                theme.palette.mode === 'dark' ? 0.18 : 0.08
                            ),
                            borderRadius: 2,
                            border: '1px solid',
                            borderColor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.45 : 0.35),
                        }}
                    >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="body2" fontWeight={600} color="text.secondary">
                                รวมทั้งหมด
                            </Typography>
                            <Typography variant="h5" fontWeight={700} color="primary.main">
                                ฿{total.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </Typography>
                        </Box>
                    </Box>
                </Stack>
            </DialogContent>

            <DialogActions sx={{ p: 2.5, gap: 1 }}>
                <Button onClick={onClose} color="inherit" sx={{ borderRadius: 2 }}>
                    ยกเลิก
                </Button>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={handleConfirm}
                    disabled={!isValid}
                    sx={{ borderRadius: 2, px: 3 }}
                >
                    เพิ่มรายการ
                </Button>
            </DialogActions>
        </Dialog>
    );
};
