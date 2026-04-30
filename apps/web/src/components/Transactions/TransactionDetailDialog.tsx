import React from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Grid2,
    Typography,
    Box,
    Chip,
    Divider,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper
} from '@mui/material';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import dayjs from 'dayjs';
import 'dayjs/locale/th';
import { Transaction, TransactionType, TransactionCategory } from '@/features/Finance/Services/transactionService';
import { getPaymentMethodText } from '@/constants/paymentMethod';

interface TransactionDetailDialogProps {
    open: boolean;
    onClose: () => void;
    transaction: Transaction | null;
}

const TransactionDetailDialog: React.FC<TransactionDetailDialogProps> = ({
    open,
    onClose,
    transaction
}) => {
    if (!transaction) return null;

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

    const DetailItem = ({ label, value, isAmount = false }: { label: string, value: React.ReactNode, isAmount?: boolean; }) => (
        <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary" display="block">
                {label}
            </Typography>
            {isAmount ? (
                <Typography variant="h6" fontWeight="bold" color={transaction.type === TransactionType.INCOME ? 'success.main' : 'error.main'}>
                    {value}
                </Typography>
            ) : (
                <Typography variant="body1">
                    {value}
                </Typography>
            )}
        </Box>
    );

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>รายละเอียดรายการ</DialogTitle>
            <DialogContent>
                <Grid2 container spacing={2}>
                    <Grid2 size={{ xs: 12 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Chip
                                label={transaction.type === TransactionType.INCOME ? 'รายรับ' : 'รายจ่าย'}
                                color={transaction.type === TransactionType.INCOME ? 'success' : 'error'}
                            />
                            <Typography variant="body2" color="text.secondary">
                                {format(new Date(transaction.transactionDate || transaction.createdAt), 'dd MMMM yyyy', { locale: th })}
                            </Typography>
                        </Box>
                        <Divider sx={{ mb: 2 }} />
                    </Grid2>

                    <Grid2 size={{ xs: 6 }}>
                        <DetailItem label="หมวดหมู่" value={getCategoryLabel(transaction.category)} />
                    </Grid2>
                    <Grid2 size={{ xs: 6 }}>
                        <DetailItem
                            label="จำนวนเงิน"
                            value={`${transaction.type === TransactionType.INCOME ? '+' : '-'}${Number(transaction.amount).toLocaleString()} บาท`}
                            isAmount
                        />
                    </Grid2>

                    <Grid2 size={{ xs: 6 }}>
                        <DetailItem label="วิธีการชำระเงิน" value={getPaymentMethodText(transaction.paymentMethod)} />
                    </Grid2>
                    <Grid2 size={{ xs: 6 }}>
                        <DetailItem label="ผู้บันทึก" value={transaction.createdBy ? transaction.createdBy.name : '-'} />
                    </Grid2>

                    {transaction.vendor && (
                        <Grid2 size={{ xs: 12 }}>
                            <DetailItem label="คู่ค้า (Vendor)" value={transaction.vendor.name} />
                        </Grid2>
                    )}

                    {transaction.relatedRoom && (
                        <Grid2 size={{ xs: 12 }}>
                            <DetailItem label="ห้องพักที่เกี่ยวข้อง" value={`ห้อง ${transaction.relatedRoom.number}`} />
                        </Grid2>
                    )}

                    <Grid2 size={{ xs: 6 }}>
                        <DetailItem 
                            label="เช็คอิน" 
                            value={transaction.checkInDate 
                                ? dayjs(transaction.checkInDate).locale('th').format('DD MMM YYYY HH:mm')
                                : '-'
                            } 
                        />
                    </Grid2>
                    <Grid2 size={{ xs: 6 }}>
                        <DetailItem 
                            label="เช็คเอาท์" 
                            value={transaction.checkOutDate 
                                ? dayjs(transaction.checkOutDate).locale('th').format('DD MMM YYYY HH:mm')
                                : '-'
                            } 
                        />
                    </Grid2>

                    <Grid2 size={{ xs: 12 }}>
                        <DetailItem label="รายละเอียดเพิ่มเติม" value={transaction.notes || '-'} />
                    </Grid2>

                    {transaction.items && transaction.items.length > 0 && (
                        <Grid2 size={{ xs: 12 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, mt: 1 }}>รายการสินค้า / บริการ</Typography>
                            <TableContainer component={Paper} variant="outlined">
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>รายการ</TableCell>
                                            <TableCell align="right">จำนวน</TableCell>
                                            <TableCell align="right">ราคา/หน่วย</TableCell>
                                            <TableCell align="right">รวม</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {transaction.items.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell>
                                                    <Typography variant="body2">{item.name}</Typography>
                                                    {item.product && (
                                                        <Typography variant="caption" color="text.secondary">
                                                            {item.product.code}
                                                        </Typography>
                                                    )}
                                                </TableCell>
                                                <TableCell align="right">{item.quantity}</TableCell>
                                                <TableCell align="right">
                                                    {Number(item.unitPrice).toLocaleString()}
                                                </TableCell>
                                                <TableCell align="right">
                                                    {Number(item.totalPrice).toLocaleString()}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Grid2>
                    )}
                </Grid2>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>ปิด</Button>
            </DialogActions>
        </Dialog>
    );
};

export default TransactionDetailDialog;
