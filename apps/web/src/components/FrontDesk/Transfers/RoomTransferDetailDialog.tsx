import React from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Grid2,
    Typography,
    Chip,
    Divider,
    Box,
} from '@mui/material';
import type { RoomTransferResponseDto } from '@hms/shared';

interface RoomTransferDetailDialogProps {
    open: boolean;
    transfer: RoomTransferResponseDto | null;
    onClose: () => void;
    onApprove?: (id: string) => void;
    onReject?: (id: string) => void;
}

const RoomTransferDetailDialog: React.FC<RoomTransferDetailDialogProps> = ({
    open,
    transfer,
    onClose,
    onApprove,
    onReject,
}) => {
    if (!transfer) return null;

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending':
                return 'warning';
            case 'approved':
                return 'info';
            case 'completed':
                return 'success';
            case 'rejected':
                return 'error';
            default:
                return 'default';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'pending':
                return 'รออนุมัติ';
            case 'approved':
                return 'อนุมัติแล้ว';
            case 'completed':
                return 'เสร็จสิ้น';
            case 'rejected':
                return 'ปฏิเสธ';
            default:
                return status;
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6">รายละเอียดการย้ายห้อง</Typography>
                    <Chip label={getStatusLabel(transfer.status)} color={getStatusColor(transfer.status)} size="small" />
                </Box>
            </DialogTitle>
            <DialogContent dividers>
                <Grid2 container spacing={1}>
                    {/* Room Information */}
                    <Grid2 size={12}>
                        <Typography variant="subtitle2" color="primary" gutterBottom>
                            ข้อมูลห้อง
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            จากห้อง
                        </Typography>
                        <Typography variant="body1" fontWeight="bold">
                            {transfer.fromRoom?.roomNumber || '-'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {transfer.fromRoom?.roomType?.name || '-'}
                        </Typography>
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            ไปห้อง
                        </Typography>
                        <Typography variant="body1" fontWeight="bold">
                            {transfer.toRoom?.roomNumber || '-'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {transfer.toRoom?.roomType?.name || '-'}
                        </Typography>
                    </Grid2>

                    {/* Guest Information */}
                    <Grid2 size={12} sx={{ mt: 2 }}>
                        <Typography variant="subtitle2" color="primary" gutterBottom>
                            ข้อมูลแขก
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            ชื่อแขก
                        </Typography>
                        <Typography variant="body1">{transfer.guestName || '-'}</Typography>
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            เบอร์โทรศัพท์
                        </Typography>
                        <Typography variant="body1">{transfer.guestPhone || '-'}</Typography>
                    </Grid2>

                    {/* Transfer Details */}
                    <Grid2 size={12} sx={{ mt: 2 }}>
                        <Typography variant="subtitle2" color="primary" gutterBottom>
                            รายละเอียดการย้าย
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                    </Grid2>
                    <Grid2 size={12}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            เหตุผล
                        </Typography>
                        <Typography variant="body1">{transfer.reason || '-'}</Typography>
                    </Grid2>

                    {/* Timestamps */}
                    <Grid2 size={12} sx={{ mt: 2 }}>
                        <Typography variant="subtitle2" color="primary" gutterBottom>
                            ข้อมูลเพิ่มเติม
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            สร้างเมื่อ
                        </Typography>
                        <Typography variant="body1">
                            {new Date(transfer.createdAt).toLocaleString('th-TH', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </Typography>
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            อัพเดทล่าสุด
                        </Typography>
                        <Typography variant="body1">
                            {new Date(transfer.updatedAt).toLocaleString('th-TH', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </Typography>
                    </Grid2>
                </Grid2>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} variant="outlined">
                    ปิด
                </Button>
                {transfer.status === 'pending' && onApprove && onReject && (
                    <>
                        <Button onClick={() => onReject(transfer.id)} color="error" variant="contained">
                            ปฏิเสธ
                        </Button>
                        <Button onClick={() => onApprove(transfer.id)} color="success" variant="contained">
                            อนุมัติ
                        </Button>
                    </>
                )}
            </DialogActions>
        </Dialog>
    );
};

export default RoomTransferDetailDialog;
