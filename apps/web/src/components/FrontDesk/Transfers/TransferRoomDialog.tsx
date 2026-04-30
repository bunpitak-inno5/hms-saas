import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    MenuItem,
    Grid2,
    CircularProgress,
    Box,
    FormControlLabel,
    Checkbox,
} from '@mui/material';
import { observer } from 'mobx-react-lite';
import { roomsStore } from '@/stores/roomsStore';
import { roomsController } from '@/features/FrontDesk/Controllers/RoomsController';
import DialogConfirm from '@/components/DialogConfirm';
import type { Room, RoomTransferResponseDto } from '@hms/shared';

interface TransferRoomDialogProps {
    open: boolean;
    onClose: () => void;
    onSubmit: (data: {
        fromRoomId: string;
        toRoomId: string;
        guestName?: string;
        guestPhone?: string;
        reason?: string;
        createHousekeepingTask?: boolean;
    }) => Promise<void>;
    preselectedFromRoomId?: string;
    initialData?: RoomTransferResponseDto;
}

const TransferRoomDialog: React.FC<TransferRoomDialogProps> = observer(({
    open,
    onClose,
    onSubmit,
    preselectedFromRoomId,
    initialData
}) => {
    const [formData, setFormData] = useState({
        fromRoomId: preselectedFromRoomId || '',
        toRoomId: '',
        guestName: '',
        guestPhone: '',
        reason: '',
        createHousekeepingTask: true, // Default to true
    });
    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(false);
    const [confirmDialog, setConfirmDialog] = useState(false);

    // Update formData when preselectedFromRoomId or initialData changes
    useEffect(() => {
        if (initialData) {
            setFormData({
                fromRoomId: initialData.fromRoomId,
                toRoomId: initialData.toRoomId,
                guestName: initialData.guestName || '',
                guestPhone: initialData.guestPhone || '',
                reason: initialData.reason || '',
                createHousekeepingTask: initialData.createHousekeepingTask ?? true,
            });
        } else if (preselectedFromRoomId) {
            const selectedRoom = roomsStore.rooms.find(r => r.id === preselectedFromRoomId);
            const guest = selectedRoom?.currentGuest;

            setFormData(prev => ({
                ...prev,
                fromRoomId: preselectedFromRoomId,
                guestName: guest?.name || prev.guestName,
                guestPhone: guest?.phone || prev.guestPhone,
            }));
        } else {
            // Reset form when opening without data
            setFormData({
                fromRoomId: '',
                toRoomId: '',
                guestName: '',
                guestPhone: '',
                reason: '',
                createHousekeepingTask: true,
            });
        }
    }, [preselectedFromRoomId, initialData, open]);

    useEffect(() => {
        if (open) {
            setLoading(true);
            roomsController
                .fetchRooms()
                .finally(() => setLoading(false));
        }
    }, [open]);

    const handleChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, [field]: event.target.value }));
    };

    const handleFromRoomChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const roomId = event.target.value;
        const selectedRoom = roomsStore.rooms.find(r => r.id === roomId);
        const guest = selectedRoom?.currentGuest;

        setFormData(prev => ({
            ...prev,
            fromRoomId: roomId,
            guestName: guest?.name || '',
            guestPhone: guest?.phone || '',
        }));
    };

    const handleSubmit = () => {
        if (!formData.fromRoomId || !formData.toRoomId) {
            return;
        }

        // Open confirm dialog
        setConfirmDialog(true);
    };

    const handleConfirmSubmit = async () => {
        setConfirmDialog(false);
        setSubmitting(true);
        try {
            await onSubmit({
                fromRoomId: formData.fromRoomId,
                toRoomId: formData.toRoomId,
                guestName: formData.guestName,
                guestPhone: formData.guestPhone || undefined,
                reason: formData.reason || undefined,
                createHousekeepingTask: formData.createHousekeepingTask,
            });
            handleClose();
        } catch (error) {
            console.error('Failed to create transfer:', error);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancelSubmit = () => {
        setConfirmDialog(false);
    };

    const handleClose = () => {
        if (!submitting) {
            if (!initialData) {
                setFormData({
                    fromRoomId: preselectedFromRoomId || '',
                    toRoomId: '',
                    guestName: '',
                    guestPhone: '',
                    reason: '',
                    createHousekeepingTask: true,
                });
            }
            onClose();
        }
    };

    // Filter rooms for source (OCCUPIED only)
    // If editing, include the current fromRoom even if it's not occupied (though it should be)
    const sourceRooms = roomsStore.rooms.filter(
        room => room?.status === 'occupied' || (initialData && room.id === initialData.fromRoomId)
    );

    // Filter rooms for destination (AVAILABLE, clean, and different from source)
    // If editing, include the current toRoom
    const destinationRooms = roomsStore.rooms.filter(
        room => (room.status === 'available'
            && room.cleanStatus === 'clean'
            && room.id !== formData.fromRoomId) || (initialData && room.id === initialData.toRoomId)
    );

    const getRoomLabel = (room: Room) => {
        return `${room.number} - ${room.roomType?.name || ''} (มีแขก)`;
    };

    const getDestRoomLabel = (room: Room) => {
        return `${room.number} - ${room.roomType?.name || ''}`;
    };

    const isEditMode = !!initialData;

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <DialogTitle>{isEditMode ? 'แก้ไขการย้ายห้อง' : 'ย้ายห้อง'}</DialogTitle>
            <DialogContent>
                {loading ? (
                    <Box display="flex" justifyContent="center" py={4}>
                        <CircularProgress />
                    </Box>
                ) : (
                    <Grid2 container spacing={2} sx={{ mt: 1 }}>
                        <Grid2 size={12}>
                            <TextField
                                select
                                fullWidth
                                label="จากห้อง"
                                value={formData.fromRoomId}
                                onChange={handleFromRoomChange}
                                required
                                disabled={submitting || !!preselectedFromRoomId || isEditMode}
                                helperText="เลือกห้องที่มีแขกหรือจองแล้ว"
                            >
                                {sourceRooms.length === 0 ? (
                                    <MenuItem disabled>ไม่มีห้องที่สามารถย้ายได้</MenuItem>
                                ) : (
                                    sourceRooms.map(room => (
                                        <MenuItem key={room.id} value={room.id}>
                                            {getRoomLabel(room)}
                                        </MenuItem>
                                    ))
                                )}
                            </TextField>
                        </Grid2>

                        <Grid2 size={12}>
                            <TextField
                                select
                                fullWidth
                                label="ไปห้อง"
                                value={formData.toRoomId}
                                onChange={handleChange('toRoomId')}
                                required
                                disabled={submitting || !formData.fromRoomId || isEditMode}
                                helperText="เลือกห้องว่างที่สะอาดแล้ว"
                            >
                                {destinationRooms.length === 0 ? (
                                    <MenuItem disabled>
                                        {formData.fromRoomId ? 'ไม่มีห้องว่างประเภทเดียวกัน' : 'กรุณาเลือกห้องต้นทางก่อน'}
                                    </MenuItem>
                                ) : (
                                    destinationRooms.map(room => (
                                        <MenuItem key={room.id} value={room.id}>
                                            {getDestRoomLabel(room)}
                                        </MenuItem>
                                    ))
                                )}
                            </TextField>
                        </Grid2>

                        <Grid2 size={12}>
                            <TextField
                                fullWidth
                                label="ชื่อแขก"
                                value={formData.guestName}
                                onChange={handleChange('guestName')}
                                disabled={submitting}
                                helperText="ระบุชื่อแขก (ถ้ามี)"
                            />
                        </Grid2>

                        <Grid2 size={12}>
                            <TextField
                                fullWidth
                                label="เบอร์โทรศัพท์"
                                value={formData.guestPhone}
                                onChange={handleChange('guestPhone')}
                                disabled={submitting}
                            />
                        </Grid2>

                        <Grid2 size={12}>
                            <TextField
                                fullWidth
                                label="เหตุผล"
                                value={formData.reason}
                                onChange={handleChange('reason')}
                                multiline
                                rows={3}
                                disabled={submitting}
                                placeholder="ระบุเหตุผลในการย้ายห้อง (ถ้ามี)"
                            />
                        </Grid2>

                        <Grid2 size={12}>
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={formData.createHousekeepingTask}
                                        onChange={(e) => setFormData(prev => ({
                                            ...prev,
                                            createHousekeepingTask: e.target.checked
                                        }))}
                                        disabled={submitting}
                                    />
                                }
                                label="ทำความสะอาดห้องเก่า"
                            />
                        </Grid2>
                    </Grid2>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={handleClose} disabled={submitting}>
                    ยกเลิก
                </Button>
                <Button
                    onClick={handleSubmit}
                    variant="contained"
                    disabled={submitting || loading || !formData.fromRoomId || !formData.toRoomId}
                >
                    {submitting ? <CircularProgress size={24} /> : (isEditMode ? 'บันทึก' : 'ย้ายห้อง')}
                </Button>
            </DialogActions>

            {/* Confirm Dialog */}
            <DialogConfirm
                open={confirmDialog}
                action="edit"
                title={isEditMode ? 'ยืนยันการแก้ไข' : 'ยืนยันการย้ายห้อง'}
                message={isEditMode ? 'คุณต้องการบันทึกการแก้ไขนี้หรือไม่?' : 'คุณต้องการย้ายห้องนี้หรือไม่?'}
                onClose={handleCancelSubmit}
                onSubmit={handleConfirmSubmit}
            />
        </Dialog>
    );
});

export default TransferRoomDialog;
