import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    CircularProgress,
    List,
    ListItem,
    ListItemText,
    Alert,
    Checkbox
} from '@mui/material';
import ApiService from '@/services/apisService';

interface OrderItem {
    id: string;
    name: string;
    quantity: number;
    total: number;
    product?: {
        name: string;
        price: number;
    };
}

interface Order {
    id: string;
    items: OrderItem[];
    totalAmount: number;
}

interface CancelCheckoutDialogProps {
    open: boolean;
    sessionId: string;
    roomNumber: string;
    onClose: () => void;
    onConfirm: (deleteItemIds: string[]) => void;
}

export const CancelCheckoutDialog: React.FC<CancelCheckoutDialogProps> = ({
    open,
    sessionId,
    roomNumber,
    onClose,
    onConfirm
}) => {
    const [loading, setLoading] = useState(false);
    const [orders, setOrders] = useState<Order[]>([]);
    const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

    useEffect(() => {
        const loadOrders = async () => {
            setLoading(true);
            try {
                const response = await ApiService.get<Order[]>(`/checkouts/${sessionId}/orders`);
                setOrders(response.data);
                // Default select all items
                const allItemIds = response.data.flatMap(o => o.items.map(i => i.id));
                setSelectedItemIds(allItemIds);
            } catch (error) {
                console.error('Failed to load orders:', error);
            } finally {
                setLoading(false);
            }
        };

        if (open && sessionId) {
            loadOrders();
        }
    }, [open, sessionId]);

    const handleToggle = (itemId: string) => {
        const currentIndex = selectedItemIds.indexOf(itemId);
        const newChecked = [...selectedItemIds];

        if (currentIndex === -1) {
            newChecked.push(itemId);
        } else {
            newChecked.splice(currentIndex, 1);
        }

        setSelectedItemIds(newChecked);
    };

    // Calculate total of selected items
    const totalAmount = orders.reduce((sum, order) => {
        const orderTotal = order.items
            .filter(item => selectedItemIds.includes(item.id))
            .reduce((itemSum, item) => {
                const itemTotal = item.product ? (item.quantity * item.product.price) : Number(item.total);
                return itemSum + itemTotal;
            }, 0);
        return sum + orderTotal;
    }, 0);

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>ยกเลิกการเช็คเอาท์ ห้อง {roomNumber}</DialogTitle>
            <DialogContent>
                <Typography gutterBottom>
                    คุณแน่ใจหรือไม่ที่จะยกเลิกการเช็คเอาท์?
                </Typography>

                {loading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                        <CircularProgress />
                    </Box>
                ) : orders.length > 0 ? (
                    <Box sx={{ mt: 2, bgcolor: 'grey.50', p: 2, borderRadius: 1 }}>
                        <Typography variant="subtitle2" gutterBottom>
                            เลือกรายการที่ต้องการลบ (รายการที่ไม่เลือกจะถูกเก็บไว้เป็นยอดค้างชำระ):
                        </Typography>
                        <List dense disablePadding sx={{ maxHeight: 300, overflow: 'auto', mb: 2 }}>
                            {orders.flatMap(order => order.items).map(item => (
                                <React.Fragment key={item.id}>
                                    <ListItem
                                        disableGutters
                                        sx={{ py: 0.5 }}
                                        secondaryAction={
                                            <Checkbox
                                                edge="end"
                                                onChange={() => handleToggle(item.id)}
                                                checked={selectedItemIds.indexOf(item.id) !== -1}
                                            />
                                        }
                                    >
                                        <ListItemText
                                            primary={item.name || item.product?.name}
                                            secondary={`จำนวน: ${item.quantity} | รวม: ฿${(item.product ? (item.quantity * item.product.price) : Number(item.total)).toLocaleString()}`}
                                        />
                                    </ListItem>
                                </React.Fragment>
                            ))}
                        </List>

                        <Box sx={{ mt: 1, pt: 1, borderTop: 1, borderColor: 'divider' }}>
                            <Typography variant="subtitle2" align="right" color="error">
                                รวมมูลค่าที่ถูกลบ: ฿{totalAmount.toLocaleString()}
                            </Typography>
                        </Box>
                    </Box>
                ) : (
                    <Alert severity="info" sx={{ mt: 2 }}>
                        ไม่มีรายการสินค้าเพิ่มเติมที่สร้างขึ้นระหว่างการเช็คเอาท์
                    </Alert>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>ปิด</Button>
                <Button
                    onClick={() => onConfirm(selectedItemIds)}
                    color="error"
                    variant="contained"
                >
                    ยืนยันการยกเลิก
                </Button>
            </DialogActions>
        </Dialog>
    );
};
