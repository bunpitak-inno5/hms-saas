import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Alert,
    CircularProgress,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import {
    Hotel as HotelIcon,
    ShoppingCart as ShoppingCartIcon,
    Warning as WarningIcon,
    Payment as PaymentIcon,
    CheckCircle as ConfirmIcon,
    CheckCircle,
} from '@mui/icons-material';
import { observer } from 'mobx-react-lite';
import { useSnackbar } from 'notistack';
import { checkoutStore } from '@/stores';
import { checkoutService } from '@/features/FrontDesk/Services/checkoutService';
import { getPaymentMethodText } from '@/constants/paymentMethod';
import { PaymentMethod } from '@hms/shared';

export const PaymentDialog = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const paymentSession = checkoutStore.paymentSession;
    const showPaymentDialog = checkoutStore.showPaymentDialog;
    const remainingBalance = checkoutStore.remainingBalance;
    const isFullyPaid = checkoutStore.isFullyPaid;
    const shouldRefund = checkoutStore.shouldRefund;
    const refundAmount = checkoutStore.refundAmount;

    const [amount, setAmount] = useState<number>(0);
    const [receivedAmount, setReceivedAmount] = useState<number>(0);
    const [method, setMethod] = useState<'cash' | 'card' | 'transfer'>('cash');
    const [note, setNote] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState('');
    const [showConfirmation, setShowConfirmation] = useState(false);

    // Calculate change
    const changeAmount = receivedAmount > amount ? receivedAmount - amount : 0;

    // Set amount to remaining balance when dialog opens
    useEffect(() => {
        if (paymentSession && showPaymentDialog) {
            // ถ้ามัดจำเกินยอดรวม ตั้งค่าเป็น 0 (ไม่ต้องชำระเพิ่ม)
            const remaining = Math.max(0, remainingBalance);
            setAmount(remaining);
            setReceivedAmount(remaining);
        }
    }, [paymentSession, showPaymentDialog, remainingBalance]);

    const handleClose = () => {
        if (!isProcessing) {
            checkoutStore.closePaymentDialog();
            setAmount(0);
            setReceivedAmount(0);
            setMethod('cash');
            setNote('');
            setError('');
            setShowConfirmation(false);
        }
    };

    const handlePaymentClick = () => {
        if (!paymentSession) return;

        if (amount <= 0) {
            setError('กรุณาระบุจำนวนเงิน');
            return;
        }

        if (method === 'cash' && receivedAmount < amount) {
            setError('เงินที่รับไม่เพียงพอ');
            return;
        }

        // Show confirmation dialog
        setShowConfirmation(true);
        setError('');
    };

    const handleConfirmPayment = async () => {
        if (!paymentSession) return;

        setIsProcessing(true);
        setShowConfirmation(false);

        try {
            // Convert string method to PaymentMethod enum
            const paymentMethod = method === 'cash' ? PaymentMethod.CASH
                : method === 'card' ? PaymentMethod.CARD
                    : PaymentMethod.TRANSFER;

            // Call API to process payment
            await checkoutService.processPayment(paymentSession.id, {
                amount,
                method: method as 'cash' | 'card' | 'transfer',
                note,
                receivedAmount: method === 'cash' ? receivedAmount : undefined,
                changeAmount: method === 'cash' ? changeAmount : undefined,
            });

            // Update store
            checkoutStore.updateSessionPayment(
                paymentSession.id,
                amount,
                paymentMethod,
                note
            );

            // Check if fully paid after this payment
            const session = checkoutStore.sessions.get(paymentSession.id);
            const totalAmount = Number(session?.totalAmount || 0);
            const depositAmount = Number(session?.depositAmount || 0);
            const discount = Number(session?.discount || 0);
            const newPaidAmount = Number(session?.paidAmount || 0);
            const amountDue = totalAmount - discount - depositAmount;

            // If fully paid, auto complete checkout to create billing
            if (newPaidAmount >= amountDue) {
                try {
                    await checkoutService.completeCheckout(paymentSession.id);
                    enqueueSnackbar('เช็คเอาท์สำเร็จ', { variant: 'success' });
                } catch (completeErr) {
                    console.error('Failed to auto-complete checkout:', completeErr);
                    // Still show payment success, user can manually complete
                    enqueueSnackbar('ชำระเงินสำเร็จ กรุณากดปุ่มเช็คเอาท์เพื่อออกบิล', { variant: 'warning' });
                }
            } else {
                enqueueSnackbar('ชำระเงินสำเร็จ', { variant: 'success' });
            }

            // Always close dialog after payment (whether fully paid or not)
            // If fully paid, success screen will show in main view
            // If partial, user can open payment dialog again for next payment
            setTimeout(() => {
                handleClose();
            }, 500);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการชำระเงิน');
            enqueueSnackbar('เกิดข้อผิดพลาดในการชำระเงิน', { variant: 'error' });
        } finally {
            setIsProcessing(false);
        }
    };

    if (!paymentSession) return null;

    const getChargeIcon = (type: string) => {
        switch (type) {
            case 'room':
                return <HotelIcon fontSize="small" />;
            case 'minibar':
                return <ShoppingCartIcon fontSize="small" />;
            case 'damage':
                return <WarningIcon fontSize="small" color="warning" />;
            default:
                return <ShoppingCartIcon fontSize="small" />;
        }
    };

    return (
        <Dialog
            open={showPaymentDialog}
            onClose={handleClose}
            maxWidth={false}
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 2,
                    maxHeight: { xs: 'calc(100dvh - 24px)', sm: '90vh' },
                    m: { xs: 1.5, sm: 'auto' },
                    width: { xs: 'calc(100% - 24px)', sm: 800 },
                    maxWidth: { xs: 'calc(100% - 24px)', sm: 800 },
                },
            }}
        >
            <DialogTitle>
                <Box display="flex" alignItems="center" gap={1}>
                    <PaymentIcon color="primary" />
                    <Typography variant="h6" fontWeight={600}>
                        ชำระเงิน - ห้อง {paymentSession.room.number}
                    </Typography>
                </Box>
            </DialogTitle>

            <DialogContent>
                <Grid container spacing={3}>
                    {/* Guest Info */}
                    <Grid size={{ xs: 12 }}>
                        <Paper variant="outlined" sx={{ p: 2 }}>
                            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                ข้อมูลแขก
                            </Typography>
                            <Typography variant="body1" fontWeight={600}>
                                {paymentSession.guestName}
                            </Typography>
                            {paymentSession.guestPhone && (
                                <Typography variant="body2" color="text.secondary">
                                    {paymentSession.guestPhone}
                                </Typography>
                            )}
                            <Typography variant="body2" color="text.secondary">
                                เช็คอิน: {paymentSession.checkInDate.toLocaleDateString('th-TH')}
                                {' - '}
                                เช็คเอาท์: {paymentSession.checkOutDate.toLocaleDateString('th-TH')}
                            </Typography>
                        </Paper>
                    </Grid>

                    {/* Charges Table */}
                    <Grid size={{ xs: 12 }}>
                        <Typography variant="subtitle2" gutterBottom>
                            รายการค่าใช้จ่าย
                        </Typography>
                        <TableContainer component={Paper} variant="outlined">
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>รายการ</TableCell>
                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>จำนวน</TableCell>
                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>ราคาต่อหน่วย</TableCell>
                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>รวม</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {paymentSession.charges.map((charge) => (
                                        <TableRow key={charge.id}>
                                            <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                                <Box display="flex" alignItems="center" gap={1}>
                                                    {getChargeIcon(charge.type)}
                                                    <Typography variant="body2" noWrap>
                                                        {charge.description}
                                                    </Typography>
                                                </Box>
                                            </TableCell>
                                            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{charge.quantity}</TableCell>
                                            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                ฿{charge.unitPrice.toLocaleString()}
                                            </TableCell>
                                            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                ฿{charge.total.toLocaleString()}
                                            </TableCell>
                                        </TableRow>
                                    ))}

                                    {/* Total */}
                                    <TableRow>
                                        <TableCell colSpan={3}>
                                            <Typography variant="body1" fontWeight={600}>
                                                ยอดรวมทั้งหมด
                                            </Typography>
                                        </TableCell>
                                        <TableCell align="right">
                                            <Typography variant="h6" fontWeight={600} color="primary.main">
                                                ฿{paymentSession.totalAmount.toLocaleString()}
                                            </Typography>
                                        </TableCell>
                                    </TableRow>

                                    {/* Discount */}
                                    {(paymentSession.discount || 0) > 0 && (
                                        <TableRow>
                                            <TableCell colSpan={3}>
                                                <Typography variant="body2" color="text.secondary">
                                                    ส่วนลด
                                                </Typography>
                                            </TableCell>
                                            <TableCell align="right">
                                                <Typography variant="body2" color="error.main">
                                                    -฿{(paymentSession.discount || 0).toLocaleString()}
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    )}

                                    {/* Deposit */}
                                    {paymentSession.depositAmount > 0 && (
                                        <TableRow>
                                            <TableCell colSpan={3}>
                                                <Typography variant="body2" color="text.secondary">
                                                    ค่ามัดจำ
                                                </Typography>
                                            </TableCell>
                                            <TableCell align="right">
                                                <Typography variant="body2" color="success.main">
                                                    -฿{paymentSession.depositAmount.toLocaleString()}
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    )}

                                    {/* Paid */}
                                    {paymentSession.paidAmount > 0 && (
                                        <TableRow>
                                            <TableCell colSpan={3}>
                                                <Typography variant="body2" color="text.secondary">
                                                    ชำระแล้ว
                                                </Typography>
                                            </TableCell>
                                            <TableCell align="right">
                                                <Typography variant="body2" color="success.main">
                                                    -฿{paymentSession.paidAmount.toLocaleString()}
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    )}

                                    {/* Remaining or Refund */}
                                    <TableRow>
                                        <TableCell colSpan={3}>
                                            <Typography variant="body1" fontWeight={600}>
                                                {shouldRefund ? 'คืนเงินให้ลูกค้า' : 'คงเหลือ'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell align="right">
                                            <Typography
                                                variant="h6"
                                                fontWeight={600}
                                                color={shouldRefund ? 'success.main' : 'error.main'}
                                            >
                                                {shouldRefund ? '+' : ''}฿{Math.abs(remainingBalance).toLocaleString()}
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Grid>

                    {/* Refund Alert */}
                    {shouldRefund && (
                        <Grid size={12}>
                            <Alert severity="success" icon={<CheckCircle />}>
                                <Typography variant="body1" fontWeight={600}>
                                    ไม่ต้องชำระเงินเพิ่ม - กรุณาคืนเงิน ฿{refundAmount.toLocaleString()} ให้ลูกค้า
                                </Typography>
                                <Typography variant="body2" sx={{ mt: 0.5 }}>
                                    เงินมัดจำ: ฿{paymentSession?.depositAmount.toLocaleString()} | ยอดรวม: ฿{paymentSession?.totalAmount.toLocaleString()}
                                </Typography>
                            </Alert>
                        </Grid>
                    )}

                    {/* Payment Form */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="จำนวนเงินที่ต้องชำระ"
                            type="text"
                            value={amount}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                    const val = value === '' ? 0 : Number(value);
                                    setAmount(val);
                                    // Auto-update received amount if it's less than payment amount
                                    if (receivedAmount < val) {
                                        setReceivedAmount(val);
                                    }
                                }
                            }}
                            InputProps={{
                                startAdornment: '฿',
                            }}
                            helperText={shouldRefund ? 'ไม่ต้องชำระเงินเพิ่ม' : `คงเหลือ: ฿${Math.max(0, remainingBalance).toLocaleString()}`}
                            disabled={isProcessing || isFullyPaid || shouldRefund}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                        <FormControl fullWidth disabled={isProcessing || isFullyPaid}>
                            <InputLabel>วิธีการชำระ</InputLabel>
                            <Select
                                value={method}
                                onChange={(e) => setMethod(e.target.value as 'cash' | 'card' | 'transfer')}
                                label="วิธีการชำระ"
                            >
                                <MenuItem value="cash">เงินสด</MenuItem>
                                <MenuItem value="card">บัตรเครดิต/เดบิต</MenuItem>
                                <MenuItem value="transfer">โอนเงิน</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>

                    {/* Received Amount - Only show for cash */}
                    {method === 'cash' && (
                        <>
                            <Grid size={{ xs: 12, md: 6 }}>
                                <TextField
                                    fullWidth
                                    label="เงินที่รับจากลูกค้า"
                                    type="text"
                                    value={receivedAmount}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                            setReceivedAmount(value === '' ? 0 : Number(value));
                                        }
                                    }}
                                    InputProps={{
                                        startAdornment: '฿',
                                    }}
                                    disabled={isProcessing || isFullyPaid}
                                />
                            </Grid>

                            <Grid size={{ xs: 12, md: 6 }}>
                                <TextField
                                    fullWidth
                                    label="เงินทอน"
                                    type="number"
                                    value={changeAmount}
                                    InputProps={{
                                        startAdornment: '฿',
                                        readOnly: true,
                                    }}
                                    sx={{
                                        '& .MuiInputBase-input': {
                                            color: changeAmount > 0 ? 'success.main' : 'text.primary',
                                            fontWeight: changeAmount > 0 ? 600 : 400,
                                        }
                                    }}
                                    disabled
                                />
                            </Grid>
                        </>
                    )}

                    <Grid size={{ xs: 12 }}>
                        <TextField
                            fullWidth
                            label="หมายเหตุ (ถ้ามี)"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            multiline
                            rows={2}
                            disabled={isProcessing}
                        />
                    </Grid>

                    {error && (
                        <Grid size={{ xs: 12 }}>
                            <Alert severity="error">{error}</Alert>
                        </Grid>
                    )}
                </Grid>
            </DialogContent>

            <DialogActions>
                <Button onClick={handleClose} disabled={isProcessing}>
                    ยกเลิก
                </Button>
                <Button
                    variant="contained"
                    onClick={handlePaymentClick}
                    disabled={isProcessing || amount <= 0}
                    startIcon={<PaymentIcon />}
                >
                    ชำระเงิน
                </Button>
            </DialogActions>

            {/* Confirmation Dialog */}
            <Dialog
                open={showConfirmation}
                onClose={() => !isProcessing && setShowConfirmation(false)}
                maxWidth="xs"
                fullWidth
            >
                <DialogTitle>
                    <Box display="flex" alignItems="center" gap={1}>
                        <ConfirmIcon color="primary" />
                        <Typography variant="h6" fontWeight={600}>
                            ยืนยันการชำระเงิน
                        </Typography>
                    </Box>
                </DialogTitle>
                <DialogContent>
                    <Box sx={{ textAlign: 'center', py: 2 }}>
                        <Typography variant="body1" gutterBottom>
                            ต้องการชำระเงินจำนวน
                        </Typography>
                        <Typography variant="h4" fontWeight={700} color="primary.main" gutterBottom>
                            ฿{amount.toLocaleString()}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            ผ่าน{getPaymentMethodText(method)}
                        </Typography>

                        {method === 'cash' && changeAmount > 0 && (
                            <Box sx={{ mt: 2, p: 2, bgcolor: 'success.lighter', borderRadius: 1 }}>
                                <Typography variant="body2" color="text.secondary">
                                    เงินทอน
                                </Typography>
                                <Typography variant="h5" fontWeight={600} color="success.dark">
                                    ฿{changeAmount.toLocaleString()}
                                </Typography>
                            </Box>
                        )}
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setShowConfirmation(false)} disabled={isProcessing}>
                        ยกเลิก
                    </Button>
                    <Button
                        variant="contained"
                        color="primary"
                        onClick={handleConfirmPayment}
                        disabled={isProcessing}
                        startIcon={isProcessing ? <CircularProgress size={20} /> : <ConfirmIcon />}
                    >
                        {isProcessing ? 'กำลังดำเนินการ...' : 'ยืนยัน'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Dialog>
    );
});
