import { useRef, useState, useEffect } from 'react';
import { useReactToPrint } from 'react-to-print';
import { observer } from 'mobx-react-lite';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Box,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Divider,
    IconButton,
    Checkbox,
    Stack,
    useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
    Close as CloseIcon,
    Print as PrintIcon,
    Edit as EditIcon,
    Save as SaveIcon,
} from '@mui/icons-material';
import type { CheckoutSession } from '@/stores/checkoutStore';
import { BillingType } from '@hms/shared';
import { hotelsStore } from '@/stores/hotelsStore';
import { getPaymentMethodText } from '@/constants/paymentMethod';

import { UpdateBillingInfoDto } from '@hms/shared';

interface ReceiptDialogProps {
    open: boolean;
    onClose: () => void;
    session: CheckoutSession | null;
    onSave?: (sessionId: string, data: UpdateBillingInfoDto) => Promise<void>;
}

export const ReceiptDialog = observer(({ open, onClose, session, onSave }: ReceiptDialogProps) => {
    const theme = useTheme();
    const isNarrowScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const receiptRef = useRef<HTMLDivElement>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedCharges, setSelectedCharges] = useState<Set<string>>(new Set());

    const displayTextOrDash = (value?: string | null) => {
        const normalized = typeof value === 'string' ? value.trim() : '';
        return normalized.length > 0 ? normalized : '-';
    };

    const handleClose = () => {
        setIsEditing(false);
        onClose();
    };

    const [formData, setFormData] = useState({
        guestName: '',
        guestPhone: '',
        guestCitizenId: '',
        companyName: '',
        taxId: '',
        address: '',
        subDistrict: '',
        district: '',
        province: '',
        zipCode: '',
    });

    useEffect(() => {
        if (session) {
            // Combine address parts for free text editing if needed
            const fullAddress = [
                session.address,
                session.subDistrict,
                session.district,
                session.province,
                session.zipCode
            ].filter(Boolean).join(' ');

            setFormData({
                guestName: session.guestName || '',
                guestPhone: session.guestPhone || '',
                guestCitizenId: session.guestCitizenId || '',
                companyName: session.companyName || '',
                taxId: session.taxId || '',
                address: fullAddress || '', // Use combined address for free text
                subDistrict: '', // Clear individual parts as we use free text
                district: '',
                province: '',
                zipCode: '',
            });

            // Initialize all charges as selected
            setSelectedCharges(new Set(session.charges.map(c => c.id)));
        }
    }, [session]);

    const handleToggleCharge = (chargeId: string) => {
        setSelectedCharges(prev => {
            const newSet = new Set(prev);
            if (newSet.has(chargeId)) {
                newSet.delete(chargeId);
            } else {
                newSet.add(chargeId);
            }
            return newSet;
        });
    };

    const filteredCharges = session?.charges.filter(c => selectedCharges.has(c.id)) || [];

    const handleSave = async () => {
        if (!session) return;
        try {
            const updateData = {
                ...formData,
                subDistrict: '',
                district: '',
                province: '',
                zipCode: '',
                isTaxInvoiceRequired: true
            };

            if (onSave) {
                await onSave(session.id, updateData);
                // Update session state immediately for instant UI feedback
                Object.assign(session, {
                    guestName: formData.guestName,
                    guestPhone: formData.guestPhone,
                    guestCitizenId: formData.guestCitizenId,
                    companyName: formData.companyName,
                    taxId: formData.taxId,
                    address: formData.address,
                    subDistrict: '',
                    district: '',
                    province: '',
                    zipCode: ''
                });
            }
            setIsEditing(false);
        } catch (error) {
            console.error('Failed to update billing info:', error);
        }
    };

    const handlePrint = useReactToPrint({
        contentRef: receiptRef,
        documentTitle: `ใบเสร็จรับเงิน-${session?.room.number}-${new Date().toLocaleDateString('th-TH')}`,
    });

    if (!session) return null;

    // Backend stores timestamps in UTC. JS Date already renders in local timezone for display,
    // so we MUST NOT manually add/subtract timezone offsets here (it will double-shift, e.g. +7 for Thailand).
    const receiptDate = session.createdAt ? new Date(session.createdAt) : new Date();

    const receiptNumber = `R${receiptDate.getFullYear()}${String(receiptDate.getMonth() + 1).padStart(2, '0')}${String(receiptDate.getDate()).padStart(2, '0')}-${session.room.number}`;


    const calculateTotalAmount = () => {
        // Use quantity from charges instead of calculating from time difference
        // This ensures consistency with the billed amount

        if (session.billingType === BillingType.DAILY) {
            const totalQuantity = session.charges
                .filter(c => c.type === 'room' && c.description.includes('คืน'))
                .reduce((sum, c) => sum + c.quantity, 0);
            return `${totalQuantity} คืน`;
        } else {
            // Hourly or Temporary
            let totalHours = 0;

            session.charges.filter(c => c.type === 'room').forEach(c => {
                // For temporary billing, the base charge (quantity 1) represents X hours (from hotel config)
                if (session.billingType === BillingType.TEMPORARY && c.description.includes('ชั่วคราว')) {
                    const temporaryStayHours = hotelsStore.currentHotel?.temporaryStay || 3;
                    totalHours += (c.quantity * temporaryStayHours);
                } else {
                    // Regular hourly charge or overstay (quantity = hours)
                    totalHours += c.quantity;
                }
            });

            return `${totalHours} ชั่วโมง`;
        }
    };

    return (
        <Dialog
            open={open}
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
            <DialogTitle sx={isNarrowScreen ? { pb: 1, px: 2, pt: 2 } : undefined}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" fontWeight={600}>
                        ใบเสร็จรับเงิน
                    </Typography>
                    <IconButton onClick={handleClose} size="small">
                        <CloseIcon />
                    </IconButton>
                </Box>
            </DialogTitle>

            <DialogContent
                dividers={!isNarrowScreen ? true : false}
                sx={isNarrowScreen ? { px: 2, py: 1 } : undefined}
            >
                {/* Printable Receipt */}
                <Box ref={receiptRef} className="receipt-container" sx={{
                    p: isNarrowScreen ? 1.5 : 3,
                    bgcolor: 'white',
                    color: 'black',
                    maxWidth: '100%',
                    margin: '0 auto',
                    '& *': {
                        color: 'black !important',
                    },
                    '& .MuiInputBase-input, & input, & textarea': {
                        p: 0.5,
                        fontSize: '0.875rem',
                        border: '1px dashed #ccc',
                        borderRadius: 1,
                        '&:focus': {
                            border: '1px solid #1976d2',
                            outline: 'none',
                        }
                    }
                }}>
                    {/* Hotel Header */}
                    <Box className="receipt-header" sx={{ textAlign: 'center', mb: 2 }}>
                        <Typography variant="h5" fontWeight={700} sx={{ mb: 1, fontSize: '1.25rem' }}>
                            The Secret Garden Hotel
                        </Typography>
                        <Typography variant="body2" sx={{ fontSize: '0.8125rem', mb: 0.25, lineHeight: 1.6 }}>
                            555 ตำบล ห้วยขมิ้น อำเภอหนองแค สระบุรี 18230
                        </Typography>
                        <Typography variant="body2" sx={{ fontSize: '0.8125rem', lineHeight: 1.6 }}>
                            โทร: 092-282-9522
                        </Typography>
                    </Box>

                    <Divider sx={{ my: 2, borderStyle: 'dashed' }} />

                    {/* Receipt Title */}
                    <Box sx={{ mb: 2, position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                        <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1.1rem' }}>
                            ใบเสร็จรับเงิน
                        </Typography>
                        <Box sx={{ position: 'absolute', right: 0, top: 0, display: 'flex', gap: 1, '@media print': { display: 'none' } }}>
                            {!isEditing ? (
                                <Button
                                    startIcon={<EditIcon />}
                                    size="small"
                                    onClick={() => setIsEditing(true)}
                                    variant="outlined"
                                    sx={{ minWidth: 'auto' }}
                                >
                                    แก้ไข
                                </Button>
                            ) : (
                                <Button
                                    startIcon={<SaveIcon />}
                                    size="small"
                                    onClick={handleSave}
                                    variant="contained"
                                    color="primary"
                                    sx={{ minWidth: 'auto' }}
                                >
                                    บันทึก
                                </Button>
                            )}
                        </Box>
                    </Box>

                    {/* Receipt Info */}
                    <Box className="info-section" sx={{ mb: 2, p: 2, bgcolor: '#fafafa', borderRadius: 1 }}>
                        <Box className="info-grid" sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                            gap: 2,
                            '& .info-row': {
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                gap: 1,
                                mb: 0.75,
                            },
                            '& .info-label': {
                                fontSize: '0.8125rem',
                                fontWeight: 500,
                                minWidth: 80,
                                flexShrink: 0,
                            },
                            '& .info-value': {
                                fontSize: '0.8125rem',
                                fontWeight: 600,
                                textAlign: 'right',
                                flex: 1,
                            }
                        }}>
                            <Box>
                                <Box className="info-row">
                                    <span className="info-label">เลขที่:</span>
                                    <span className="info-value">{receiptNumber}</span>
                                </Box>
                                <Box className="info-row">
                                    <span className="info-label">วันที่:</span>
                                    <span className="info-value">{receiptDate.toLocaleDateString('th-TH', {
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric',
                                    })}</span>
                                </Box>
                                <Box className="info-row">
                                    <span className="info-label">เวลา:</span>
                                    <span className="info-value">{receiptDate.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}</span>
                                </Box>
                                <Box className="info-row">
                                    <span className="info-label">ห้อง:</span>
                                    <span className="info-value">{session.room.number}</span>
                                </Box>
                            </Box>
                            <Box>
                                <Box className="info-row">
                                    <span className="info-label">ชื่อแขก:</span>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            value={formData.guestName}
                                            onChange={(e) => setFormData({ ...formData, guestName: e.target.value })}
                                            className="info-value"
                                            style={{ textAlign: 'right' }}
                                        />
                                    ) : (
                                        <span className="info-value">{displayTextOrDash(session.guestName)}</span>
                                    )}
                                </Box>
                                <Box className="info-row">
                                    <span className="info-label">โทร:</span>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            value={formData.guestPhone}
                                            onChange={(e) => setFormData({ ...formData, guestPhone: e.target.value })}
                                            className="info-value"
                                            style={{ textAlign: 'right' }}
                                        />
                                    ) : (
                                        <span className="info-value">{displayTextOrDash(session.guestPhone)}</span>
                                    )}
                                </Box>
                                <Box className="info-row">
                                    <span className="info-label">เลขบัตรประชาชน:</span>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            value={formData.guestCitizenId}
                                            onChange={(e) => setFormData({ ...formData, guestCitizenId: e.target.value })}
                                            className="info-value"
                                            style={{ textAlign: 'right' }}
                                        />
                                    ) : (
                                        <span className="info-value">{displayTextOrDash(session.guestCitizenId)}</span>
                                    )}
                                </Box>
                                <Box className="info-row">
                                    <span className="info-label">บริษัท:</span>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            value={formData.companyName}
                                            onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                                            className="info-value"
                                            style={{ textAlign: 'right' }}
                                        />
                                    ) : (
                                        <span className="info-value">{displayTextOrDash(session.companyName)}</span>
                                    )}
                                </Box>
                                <Box className="info-row">
                                    <span className="info-label">เลขประจำตัวผู้เสียภาษี:</span>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            value={formData.taxId}
                                            onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                                            className="info-value"
                                            style={{ textAlign: 'right' }}
                                        />
                                    ) : (
                                        <span className="info-value">{displayTextOrDash(session.taxId)}</span>
                                    )}
                                </Box>
                                <Box className="info-row" sx={{ alignItems: 'flex-start !important' }}>
                                    <span className="info-label">ที่อยู่:</span>
                                    {isEditing ? (
                                        <textarea
                                            value={formData.address}
                                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                            rows={2}
                                            className="info-value"
                                            style={{
                                                textAlign: 'right',
                                                resize: 'vertical',
                                                fontFamily: 'inherit'
                                            }}
                                        />
                                    ) : (
                                        <span className="info-value" style={{ lineHeight: 1.5 }}>
                                            {(() => {
                                                const addressText = [
                                                    session.address,
                                                    session.subDistrict,
                                                    session.district,
                                                    session.province,
                                                    session.zipCode,
                                                ].filter(Boolean).join(' ');
                                                return addressText.trim().length > 0 ? addressText : '-';
                                            })()}
                                        </span>
                                    )}
                                </Box>
                            </Box>
                        </Box>
                    </Box>

                    {/* Stay Period */}
                    <Box className="stay-period" sx={{ mb: 2, p: 1.5, bgcolor: '#f8f8f8', borderRadius: 1 }}>
                        <Box sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 1.5,
                            flexWrap: 'wrap'
                        }}>
                            <Box sx={{ textAlign: 'center', flex: 1, minWidth: 100 }}>
                                <Typography variant="caption" sx={{ fontSize: '0.7rem', display: 'block', mb: 0.5 }}>
                                    เช็คอิน
                                </Typography>
                                <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                                    {session.checkInDate.toLocaleDateString('th-TH', {
                                        day: 'numeric',
                                        month: 'short',
                                        year: '2-digit',
                                    })}{' '}
                                    {session.checkInDate.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                            </Box>

                            <Typography sx={{ fontSize: '1rem' }}>→</Typography>

                            <Box sx={{ textAlign: 'center', flex: 1, minWidth: 100 }}>
                                <Typography variant="caption" sx={{ fontSize: '0.7rem', display: 'block', mb: 0.5 }}>
                                    เช็คเอาท์
                                </Typography>
                                <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                                    {session.checkOutDate.toLocaleDateString('th-TH', {
                                        day: 'numeric',
                                        month: 'short',
                                        year: '2-digit',
                                    })}{' '}
                                    {session.checkOutDate.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                            </Box>

                            <Divider orientation="vertical" flexItem sx={{ borderColor: '#ddd' }} />

                            <Box sx={{ textAlign: 'center', flex: 1, minWidth: 80 }}>
                                <Typography variant="caption" sx={{ fontSize: '0.7rem', display: 'block', mb: 0.5 }}>
                                    ระยะเวลา
                                </Typography>
                                <Typography variant="body2" fontWeight={700} sx={{ fontSize: '0.875rem' }}>
                                    {calculateTotalAmount()}
                                </Typography>
                            </Box>
                        </Box>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    {/* Charges Table */}
                    <TableContainer sx={{ mb: 3 }}>
                        <Table size="small">
                            <TableHead>
                                <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>รายการ</TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 700, py: 1.5 }}>จำนวน</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 700, py: 1.5 }}>ราคา/หน่วย</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 700, py: 1.5 }}>รวม</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {session.charges.map((charge, index) => {
                                    const isSelected = selectedCharges.has(charge.id);
                                    const shouldShow = isSelected;

                                    return (
                                        <TableRow
                                            key={charge.id}
                                            onClick={() => handleToggleCharge(charge.id)}
                                            sx={{
                                                '&:last-child td': { borderBottom: 0 },
                                                opacity: isSelected ? 1 : 0.4,
                                                cursor: 'pointer',
                                                '&:hover': {
                                                    bgcolor: 'action.hover'
                                                },
                                                '@media print': {
                                                    display: shouldShow ? 'table-row' : 'none'
                                                }
                                            }}
                                        >
                                            <TableCell sx={{ py: 1.5 }}>
                                                <Checkbox
                                                    checked={isSelected}
                                                    size="small"
                                                    sx={{ mr: 1, '@media print': { display: 'none' } }}
                                                />
                                                {index + 1}. {charge.description}
                                            </TableCell>
                                            <TableCell align="center" sx={{ py: 1.5 }}>{charge.quantity}</TableCell>
                                            <TableCell align="right" sx={{ py: 1.5 }}>
                                                ฿{charge.unitPrice.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                            </TableCell>
                                            <TableCell align="right" sx={{ py: 1.5 }}>
                                                ฿{charge.total.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </TableContainer>

                    <Divider sx={{ my: 2 }} />

                    {/* Summary */}
                    <Box sx={{ mb: 3 }}>
                        {/* Subtotal */}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5, px: 2 }}>
                            <Typography variant="body1">
                                รวมเงิน
                            </Typography>
                            <Typography variant="body1" fontWeight={600}>
                                ฿{filteredCharges.reduce((sum, c) => sum + Number(c.total || 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                            </Typography>
                        </Box>

                        {/* Discount */}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5, px: 2 }}>
                            <Typography variant="body1">
                                หัก: ส่วนลด
                            </Typography>
                            <Typography variant="body1" fontWeight={600}>
                                {(session.discount || 0) > 0
                                    ? `-฿${Number(session.discount || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}`
                                    : '-'}
                            </Typography>
                        </Box>

                        {/* Paid Amount */}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5, px: 2 }}>
                            <Typography variant="body1">
                                หัก: ชำระแล้ว
                            </Typography>
                            <Typography variant="body1" fontWeight={600}>
                                {(session.paidAmount || 0) > 0
                                    ? `-฿${Number(session.paidAmount || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}`
                                    : '-'}
                            </Typography>
                        </Box>

                        {/* Remaining Balance */}
                        {(() => {
                            const subtotal = filteredCharges.reduce((sum, c) => sum + Number(c.total || 0), 0);
                            const remainingBalance = Math.max(0, subtotal - Number(session.discount || 0) - Number(session.paidAmount || 0));
                            return (
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5, px: 2 }}>
                                    <Typography variant="body1" fontWeight={600}>
                                        ยอดคงเหลือ
                                    </Typography>
                                    <Typography variant="body1" fontWeight={600}>
                                        {remainingBalance > 0
                                            ? `฿${remainingBalance.toLocaleString('th-TH', { minimumFractionDigits: 2 })}`
                                            : '-'}
                                    </Typography>
                                </Box>
                            );
                        })()}

                        <Divider sx={{ mb: 2, borderStyle: 'dashed' }} />

                        {/* Deposit */}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5, px: 2 }}>
                            <Typography variant="body1">
                                หัก: ค่ามัดจำ
                            </Typography>
                            <Typography variant="body1" fontWeight={600}>
                                {(session.depositAmount || 0) > 0
                                    ? `-฿${Number(session.depositAmount || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}`
                                    : '-'}
                            </Typography>
                        </Box>

                        {/* Final Calculation */}
                        {(() => {
                            // Logic:
                            // 1. Calculate remaining balance after payment (Total - Discount - Paid)
                            // 2. Apply deposit to cover remaining balance
                            // 3. Result is either Net Payable (positive) or Refund (negative)

                            const subtotal = filteredCharges.reduce((sum, c) => sum + Number(c.total || 0), 0);
                            const balanceAfterPayment = subtotal - Number(session.discount || 0) - Number(session.paidAmount || 0);
                            const netResult = balanceAfterPayment - Number(session.depositAmount || 0);

                            // If netResult > 0: Customer needs to pay more
                            // If netResult < 0: Customer gets refund
                            // If netResult = 0: All settled

                            const isRefund = netResult < -0.01;
                            const label = isRefund ? 'ยอดเงินคืน' : 'ยอดชำระเพิ่ม';
                            const displayAmount = Math.abs(netResult);

                            return (
                                <Box sx={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    p: 2,
                                    bgcolor: '#f5f5f5 !important',
                                    borderRadius: 1,
                                    border: '2px solid #333'
                                }}>
                                    <Typography variant="h6" fontWeight={700}>
                                        {label}
                                    </Typography>
                                    <Typography variant="h6" fontWeight={700}>
                                        ฿{displayAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                    </Typography>
                                </Box>
                            );
                        })()}
                    </Box>

                    <Divider sx={{ my: 3 }} />

                    {/* Payment Info */}
                    <Box sx={{ mb: 3, p: 2, bgcolor: '#fafafa !important', borderRadius: 1 }}>
                        <Typography variant="body2" sx={{ mb: 0.5 }}>
                            <strong>วิธีการชำระเงิน:</strong>{' '}
                            {session.paymentMethod
                                ? getPaymentMethodText(session.paymentMethod)
                                : (session.depositAmount > 0 ? 'หักเงินมัดจำ (Deposit)' : '-')}
                        </Typography>
                        <Typography variant="body2">
                            <strong>หมายเหตุ:</strong> {displayTextOrDash(session.paymentNote)}
                        </Typography>
                    </Box>

                    <Divider sx={{ my: 3, borderStyle: 'dashed', borderColor: 'grey.400' }} />

                    {/* Footer */}
                    <Box sx={{ textAlign: 'center', mt: 4 }}>
                        <Typography variant="body1" fontWeight={600} sx={{ mb: 1 }}>
                            ขอบคุณที่ใช้บริการ
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 0.5 }}>
                            Thank you for staying with us
                        </Typography>
                        <Box sx={{ mt: 3, pt: 2, borderTop: '1px dashed #ddd' }}>
                            <Typography variant="caption" display="block">
                                ใบเสร็จนี้ออกโดยระบบอัตโนมัติ ไม่ต้องเซ็นต์
                            </Typography>
                            <Typography variant="caption">
                                This is a computer-generated receipt and does not require a signature
                            </Typography>
                        </Box>
                    </Box>
                </Box>
            </DialogContent>

            <DialogActions
                sx={
                    isNarrowScreen
                        ? {
                            px: 2,
                            pb: 'max(16px, env(safe-area-inset-bottom))',
                            pt: 1,
                        }
                        : { p: 2.5, gap: 1 }
                }
            >
                {isNarrowScreen ? (
                    <Stack spacing={1} sx={{ width: '100%' }}>
                        <Button
                            variant="contained"
                            startIcon={<PrintIcon />}
                            onClick={handlePrint}
                            disabled={isEditing}
                            fullWidth
                            sx={{ minHeight: 44 }}
                        >
                            พิมพ์ใบเสร็จ
                        </Button>
                        <Button variant="outlined" onClick={handleClose} fullWidth sx={{ minHeight: 44 }}>
                            ปิด
                        </Button>
                    </Stack>
                ) : (
                    <>
                        <Button variant="outlined" onClick={handleClose} sx={{ borderRadius: 2 }}>
                            ปิด
                        </Button>
                        <Button
                            variant="contained"
                            startIcon={<PrintIcon />}
                            onClick={handlePrint}
                            disabled={isEditing}
                            sx={{ borderRadius: 2 }}
                        >
                            พิมพ์ใบเสร็จ
                        </Button>
                    </>
                )}
            </DialogActions>
        </Dialog>
    );
});
