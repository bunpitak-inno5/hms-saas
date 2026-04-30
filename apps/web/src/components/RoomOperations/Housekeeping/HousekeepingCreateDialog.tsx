import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    MenuItem,
    FormControl,
    InputLabel,
    Select,
    Grid2,
    Typography,
} from '@mui/material';
import { observer } from 'mobx-react-lite';
import type { RoomWithDetails } from '@/stores';
import { usersStore } from '@/stores/usersStore';

interface HousekeepingCreateDialogProps {
    open: boolean;
    room: RoomWithDetails | null;
    onClose: () => void;
    onSubmit: (data: {
        roomId: string;
        task: 'cleaning' | 'deep_clean';
        assignedToUserId: string;
        notes: string;
    }) => Promise<void>;
}

const HousekeepingCreateDialog: React.FC<HousekeepingCreateDialogProps> = observer(({
    open,
    room,
    onClose,
    onSubmit,
}) => {
    const [formData, setFormData] = useState({
        task: 'cleaning' as 'cleaning' | 'deep_clean',
        assignedToUserId: '',
        notes: '',
    });
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement | { value: unknown; }>) => {
        setFormData(prev => ({ ...prev, [field]: event.target.value }));
    };

    const handleSubmit = async () => {
        if (!room) return;

        setSubmitting(true);
        try {
            await onSubmit({
                roomId: room.id,
                task: formData.task,
                assignedToUserId: formData.assignedToUserId || '',
                notes: formData.notes,
            });
            handleClose();
        } catch (error) {
            console.error('Failed to create housekeeping task:', error);
        } finally {
            setSubmitting(false);
        }
    };

    const handleClose = () => {
        if (!submitting) {
            setFormData({
                task: 'cleaning',
                assignedToUserId: '',
                notes: '',
            });
            onClose();
        }
    };

    const housekeepers = usersStore.getUsersByRoleCode('housekeeper');

    return (
        <Dialog open={open} onClose={handleClose} maxWidth={false} fullWidth PaperProps={{ sx: { borderRadius: 2, maxHeight: { xs: 'calc(100dvh - 24px)', sm: '90vh' }, m: { xs: 1.5, sm: 'auto' }, width: { xs: 'calc(100% - 24px)', sm: 600 }, maxWidth: { xs: 'calc(100% - 24px)', sm: 600 } } }}>
            <DialogTitle>
                <Typography variant="h6" fontWeight="bold">
                    สร้างงานแม่บ้าน
                    {room && ` - ห้อง ${room.number}`}
                </Typography>
            </DialogTitle>
            <DialogContent>
                <Grid2 container spacing={2} sx={{ mt: 1 }}>
                    <Grid2 size={12}>
                        <FormControl fullWidth>
                            <InputLabel>ประเภทงาน</InputLabel>
                            <Select
                                value={formData.task}
                                label="ประเภทงาน"
                                onChange={(e) => setFormData(prev => ({ ...prev, task: e.target.value as 'cleaning' | 'deep_clean' }))}
                                disabled={submitting}
                            >
                                <MenuItem value="cleaning">ทำความสะอาดปกติ</MenuItem>
                                <MenuItem value="deep_clean">ทำความสะอาดลึก</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid2>

                    <Grid2 size={12}>
                        <FormControl fullWidth>
                            <InputLabel>ผู้รับผิดชอบ</InputLabel>
                            <Select
                                value={formData.assignedToUserId}
                                label="ผู้รับผิดชอบ"
                                onChange={(e) => setFormData(prev => ({ ...prev, assignedToUserId: e.target.value }))}
                                disabled={submitting}
                            >
                                <MenuItem value="">
                                    <em>ไม่มอบหมาย (ทำภายหลัง)</em>
                                </MenuItem>
                                {housekeepers.map((user) => (
                                    <MenuItem key={user.id} value={user.id}>
                                        {user.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid2>

                    <Grid2 size={12}>
                        <TextField
                            fullWidth
                            label="หมายเหตุ"
                            multiline
                            rows={3}
                            value={formData.notes}
                            onChange={handleChange('notes')}
                            disabled={submitting}
                            placeholder="ระบุรายละเอียดเพิ่มเติม (ถ้ามี)"
                        />
                    </Grid2>
                </Grid2>
            </DialogContent>
            <DialogActions>
                <Button onClick={handleClose} disabled={submitting}>
                    ยกเลิก
                </Button>
                <Button
                    onClick={handleSubmit}
                    variant="contained"
                    disabled={submitting}
                >
                    สร้างงาน
                </Button>
            </DialogActions>
        </Dialog>
    );
});

export default HousekeepingCreateDialog;
