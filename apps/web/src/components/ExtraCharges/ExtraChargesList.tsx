import { observer } from 'mobx-react-lite';
import {
    Box,
    Typography,
    Paper,
    List,
    ListItem,
    ListItemText,
    ListItemSecondaryAction,
    IconButton,
    Chip,
    Divider,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import DeleteIcon from '@mui/icons-material/Delete';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import { extraChargeStore } from '@/stores/extraChargeStore';
import { useEffect, useState, useCallback } from 'react';
import AddExtraChargeDialog from './AddExtraChargeDialog';
import ordersService, { Order } from '@/services/ordersService';
import { extraChargeService } from '@/features/Inventory/Services/extraChargeService';
import { getExtraChargeCategoryLabel } from '@/utils/extraChargeHelpers';

interface ExtraChargesListProps {
    roomId: string;
    roomNumber: string;
    onDelete?: (chargeId: string) => void;
}

const ExtraChargesList = observer(function ExtraChargesList({
    roomId,
    roomNumber,
    onDelete,
}: ExtraChargesListProps) {
    const { enqueueSnackbar } = useSnackbar();
    const [showAddDialog, setShowAddDialog] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [chargeToDelete, setChargeToDelete] = useState<string | null>(null);
    const [orderItemToDelete, setOrderItemToDelete] = useState<{ orderId: string; itemId: string; } | null>(null);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [charges, unpaidOrders] = await Promise.all([
                extraChargeService.getByRoom(roomId),
                ordersService.getUnpaidOrders(roomId)
            ]);
            extraChargeStore.setChargesByRoom(roomId, charges);
            setOrders(unpaidOrders);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    }, [roomId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const charges = extraChargeStore.getByRoom(roomId);
    const extraChargesTotal = extraChargeStore.getTotalByRoom(roomId);

    // Calculate total from orders
    const ordersTotal = orders.reduce((sum, order) => {
        const orderSum = order.items.reduce((itemSum, item) => {
            const itemTotal = item.product ? (item.quantity * item.product.price) : Number(item.total);
            return itemSum + itemTotal;
        }, 0);
        return sum + orderSum;
    }, 0);
    const total = extraChargesTotal + ordersTotal;

    const handleDeleteClick = (chargeId: string) => {
        setChargeToDelete(chargeId);
        setOrderItemToDelete(null);
        setDeleteDialogOpen(true);
    };

    const handleDeleteOrderItem = (orderId: string, itemId: string) => {
        setOrderItemToDelete({ orderId, itemId });
        setChargeToDelete(null);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        try {
            if (chargeToDelete !== null) {
                await extraChargeService.delete(chargeToDelete);
                extraChargeStore.removeCharge(roomId, chargeToDelete);
                enqueueSnackbar('ลบรายการค่าใช้จ่ายแล้ว', { variant: 'info' });
                if (onDelete) {
                    onDelete(chargeToDelete);
                }
            } else if (orderItemToDelete !== null) {
                await ordersService.deleteOrderItemWithoutOrder(orderItemToDelete.itemId);
                enqueueSnackbar('ลบรายการสั่งซื้อแล้ว', { variant: 'info' });
                fetchData();
            }
        } catch (err) {
            console.error('Failed to delete item:', err);
            enqueueSnackbar('เกิดข้อผิดพลาดในการลบรายการ', { variant: 'error' });
        }
        setDeleteDialogOpen(false);
        setChargeToDelete(null);
        setOrderItemToDelete(null);
    };

    const handleDeleteCancel = () => {
        setDeleteDialogOpen(false);
        setChargeToDelete(null);
        setOrderItemToDelete(null);
    };

    const handleAddSuccess = () => {
        fetchData();
        setShowAddDialog(false);
    };

    if (loading && charges.length === 0 && orders.length === 0) {
        return (
            <Paper sx={{ p: 2 }}>
                <Typography variant="body2" color="text.secondary">
                    กำลังโหลด...
                </Typography>
            </Paper>
        );
    }

    return (
        <Box>
            <Box sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', sm: 'center' },
                gap: { xs: 1.25, sm: 0 },
                mb: 2,
            }}>
                <Typography variant="h6" fontWeight={600} sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                    รายการสั่งซื้อ / ค่าใช้จ่าย
                </Typography>
                <Button
                    variant="outlined"
                    size="small"
                    startIcon={<AddCircleOutlineIcon />}
                    onClick={() => setShowAddDialog(true)}
                    sx={{ alignSelf: { xs: 'stretch', sm: 'auto' }, minHeight: { xs: 40, sm: undefined } }}
                >
                    เพิ่มรายการ
                </Button>
            </Box>

            {charges.length === 0 && orders.length === 0 ? (
                <Paper sx={{ p: { xs: 2, sm: 3 }, textAlign: 'center', bgcolor: 'action.hover' }}>
                    <Typography variant="body2" color="text.secondary">
                        ยังไม่มีรายการ
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                        คลิก "เพิ่มรายการ" เพื่อสั่งซื้อสินค้าหรือเพิ่มค่าใช้จ่าย
                    </Typography>
                </Paper>
            ) : (
                <Paper>
                    <List disablePadding>
                        {/* Render Orders */}
                        {orders.map((order) => (
                            order.items.map((item, idx) => (
                                <Box key={`${order.id}-${idx}`}>
                                    <ListItem>
                                        <ListItemText
                                            primary={
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Typography variant="body2" fontWeight={500}>
                                                        {item.name || item.product?.name} x {item.quantity}
                                                    </Typography>
                                                    <Chip
                                                        label="Order"
                                                        size="small"
                                                        color="primary"
                                                        variant="outlined"
                                                        sx={{ fontSize: '0.7rem' }}
                                                    />
                                                </Box>
                                            }
                                        />
                                        <ListItemSecondaryAction>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <Typography variant="body1" fontWeight={600}>
                                                    ฿{(item.product ? (item.quantity * item.product.price) : Number(item.total)).toLocaleString()}
                                                </Typography>
                                                <IconButton
                                                    edge="end"
                                                    size="small"
                                                    onClick={() => handleDeleteOrderItem(order.id, item.id)}
                                                    color="error"
                                                >
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            </Box>
                                        </ListItemSecondaryAction>
                                    </ListItem>
                                    <Divider component="li" />
                                </Box>
                            ))
                        ))}

                        {/* Render Legacy Extra Charges */}
                        {charges.map((charge) => (
                            <Box key={charge.id}>
                                <ListItem>
                                    <ListItemText
                                        primary={
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <Typography variant="body2" fontWeight={500}>
                                                    {charge.description}
                                                </Typography>
                                                <Chip
                                                    label={getExtraChargeCategoryLabel(charge.category)}
                                                    size="small"
                                                    variant="outlined"
                                                    sx={{ fontSize: '0.7rem' }}
                                                />
                                            </Box>
                                        }
                                        secondary={
                                            <Typography variant="caption" color="text.secondary">
                                                {new Date(charge.createdAt).toLocaleDateString('th-TH', {
                                                    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                                                })}
                                            </Typography>
                                        }
                                    />
                                    <ListItemSecondaryAction>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Typography variant="body1" fontWeight={600}>
                                                ฿{charge.amount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                            </Typography>
                                            <IconButton
                                                edge="end"
                                                size="small"
                                                onClick={() => handleDeleteClick(charge.id)}
                                                color="error"
                                            >
                                                <DeleteIcon fontSize="small" />
                                            </IconButton>
                                        </Box>
                                    </ListItemSecondaryAction>
                                </ListItem>
                                <Divider component="li" />
                            </Box>
                        ))}
                    </List>

                    <Box sx={{
                        p: 2,
                        bgcolor: 'action.hover',
                        borderTop: '1px solid',
                        borderColor: 'divider',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <Typography variant="body1" fontWeight={600}>
                            รวมทั้งหมด
                        </Typography>
                        <Typography variant="h6" fontWeight={700} color="primary">
                            ฿{total.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </Typography>
                    </Box>
                </Paper>
            )}

            <AddExtraChargeDialog
                open={showAddDialog}
                roomId={roomId}
                roomNumber={roomNumber}
                onClose={() => setShowAddDialog(false)}
                onSuccess={handleAddSuccess}
            />

            <Dialog open={deleteDialogOpen} onClose={handleDeleteCancel}>
                <DialogTitle>ยืนยันการลบ</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        ต้องการลบรายการค่าใช้จ่ายนี้หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleDeleteCancel}>ยกเลิก</Button>
                    <Button onClick={handleDeleteConfirm} color="error" variant="contained">
                        ลบ
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
});

export default ExtraChargesList;
