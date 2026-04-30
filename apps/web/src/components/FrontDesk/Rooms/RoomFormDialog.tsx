import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Grid2,
    MenuItem,
    Typography,
    Box,
} from '@mui/material';
import type { CreateRoomDto, UpdateRoomDto, RoomTypeResponseDto } from '@hms/shared';
import type { RoomWithDetails } from '@/stores/roomsStore';
import { tokenStorage } from '@/utils/tokenStorage';

interface RoomFormDialogProps {
    open: boolean;
    room?: RoomWithDetails | null;
    roomTypes: RoomTypeResponseDto[];
    onClose: () => void;
    onSubmit: (data: CreateRoomDto | UpdateRoomDto) => Promise<void>;
}

const RoomFormDialog: React.FC<RoomFormDialogProps> = ({
    open,
    room,
    roomTypes,
    onClose,
    onSubmit,
}) => {
    const [formData, setFormData] = useState({
        number: '',
        floor: 1,
        roomTypeId: '',
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (room) {
            // Edit mode
            setFormData({
                number: room.number,
                floor: room.floor,
                roomTypeId: room.roomTypeId,
            });
        } else {
            // Create mode
            setFormData({
                number: '',
                floor: 1,
                roomTypeId: roomTypes?.[0]?.id || '',
            });
        }
        setErrors({});
    }, [room, roomTypes, open]);

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.number.trim()) {
            newErrors.number = 'กรุณาระบุเลขห้อง';
        }

        if (formData.floor < 1) {
            newErrors.floor = 'ชั้นต้องมากกว่าหรือเท่ากับ 1';
        }

        if (!formData.roomTypeId) {
            newErrors.roomTypeId = 'กรุณาเลือกประเภทห้อง';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) return;

        setLoading(true);
        try {
            if (room) {
                // Update existing room
                const updateData: UpdateRoomDto = {
                    number: formData.number,
                    floor: formData.floor,
                    roomTypeId: formData.roomTypeId,
                };
                await onSubmit(updateData);
            } else {
                // Create new room
                const createData: CreateRoomDto = {
                    hotelId: tokenStorage.getUser()?.hotelId,
                    number: formData.number,
                    floor: formData.floor,
                    roomTypeId: formData.roomTypeId,
                };
                await onSubmit(createData);
            }
            onClose();
        } catch (error) {
            console.error('Failed to save room:', error);
            // Don't close dialog on error - let user see the error message and try again
            // The error message will be shown by the controller's snackbar
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        if (!loading) {
            onClose();
        }
    };

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 2,
                },
            }}
            disablePortal={false}
        >
            <DialogTitle>
                <Typography component={'div'} variant="h6" fontWeight="bold">
                    {room ? 'แก้ไขข้อมูลห้อง' : 'เพิ่มห้องใหม่'}
                </Typography>
            </DialogTitle>

            <DialogContent>
                <Box sx={{ pt: 2 }}>
                    <Grid2 container spacing={2}>
                        {/* Room Number */}
                        <Grid2 size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                label="เลขห้อง"
                                value={formData.number}
                                onChange={(e) =>
                                    setFormData({ ...formData, number: e.target.value })
                                }
                                error={!!errors.number}
                                helperText={errors.number}
                                placeholder="เช่น 101, 201"
                                required
                                disabled={loading}
                            />
                        </Grid2>

                        {/* Floor */}
                        <Grid2 size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                label="ชั้น"
                                type="number"
                                value={formData.floor}
                                onChange={(e) =>
                                    setFormData({ ...formData, floor: parseInt(e.target.value) || 1 })
                                }
                                error={!!errors.floor}
                                helperText={errors.floor}
                                inputProps={{ min: 1, step: 1 }}
                                required
                                disabled={loading}
                            />
                        </Grid2>

                        {/* Room Type */}
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                fullWidth
                                select
                                label="ประเภทห้อง"
                                value={formData.roomTypeId}
                                onChange={(e) =>
                                    setFormData({ ...formData, roomTypeId: e.target.value })
                                }
                                error={!!errors.roomTypeId}
                                helperText={errors.roomTypeId}
                                required
                                disabled={loading}
                            >
                                {!roomTypes || roomTypes.length === 0 ? (
                                    <MenuItem disabled>
                                        ไม่มีประเภทห้อง กรุณาสร้างประเภทห้องก่อน
                                    </MenuItem>
                                ) : (
                                    roomTypes.map((type) => (
                                        <MenuItem key={type.id} value={type.id}>
                                            {type.name} - ฿{type.basePrice.toLocaleString()}
                                        </MenuItem>
                                    ))
                                )}
                            </TextField>
                        </Grid2>
                    </Grid2>
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={handleClose} disabled={loading}>
                    ยกเลิก
                </Button>
                <Button
                    variant="contained"
                    onClick={handleSubmit}
                    disabled={loading || roomTypes?.length === 0}
                >
                    {loading ? 'กำลังบันทึก...' : room ? 'บันทึก' : 'สร้าง'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default RoomFormDialog;
