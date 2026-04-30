import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Box,
} from '@mui/material';
import { observer } from 'mobx-react-lite';
import { MaintenanceTaskType, MaintenanceTaskPriority, roomsStore, usersStore } from '@/stores';
import { roomsController } from '@/features/FrontDesk/Controllers/RoomsController';
import DialogConfirm from '@/components/DialogConfirm';
import { RoomStatus } from '@hms/shared';
import { usersService } from '@/features/Settings/Services/usersService';

interface MaintenanceFormDialogProps {
    open: boolean;
    onClose: () => void;
    onSubmit: (formData: MaintenanceFormData) => Promise<void>;
    preselectedRoomId?: string;
}

export interface MaintenanceFormData {
    roomId: string;
    title: string;
    taskType: MaintenanceTaskType;
    description: string;
    priority: MaintenanceTaskPriority;
    assignedTo: string;
    isExternalContractor: boolean;
    externalContractorName: string;
    estimatedCost: string;
}

export const MaintenanceFormDialog = observer(({
    open,
    onClose,
    onSubmit,
    preselectedRoomId,
}: MaintenanceFormDialogProps) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [confirmDialog, setConfirmDialog] = useState(false);
    const [formData, setFormData] = useState<MaintenanceFormData>({
        roomId: preselectedRoomId || '',
        title: '',
        taskType: MaintenanceTaskType.REPAIR,
        description: '',
        priority: MaintenanceTaskPriority.MEDIUM,
        assignedTo: '',
        isExternalContractor: false,
        externalContractorName: '',
        estimatedCost: '0',
    });

    // Update formData when preselectedRoomId changes
    useEffect(() => {
        if (preselectedRoomId) {
            setFormData(prev => ({ ...prev, roomId: preselectedRoomId }));
        }
    }, [preselectedRoomId]);

    // Load data when dialog opens
    useEffect(() => {
        if (open) {
            if (roomsStore.rooms.length === 0) {
                roomsController.fetchRooms();
            }
            if (usersStore.users.length === 0) {
                usersService.getAll().then(response => usersStore.setUsers(response.data));
            }
        }
    }, [open]);

    const handleSubmit = async () => {
        if (!formData.roomId || !formData.title) {
            return;
        }

        // Open confirm dialog
        setConfirmDialog(true);
    };

    const handleConfirmSubmit = async () => {
        setConfirmDialog(false);
        setIsSubmitting(true);
        try {
            await onSubmit(formData);
            handleClose();
        } catch (error) {
            console.error('Failed to submit maintenance form:', error);
            // Don't close dialog on error, let user retry
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCancelSubmit = () => {
        setConfirmDialog(false);
    };

    const handleClose = () => {
        // Reset form
        setFormData({
            roomId: preselectedRoomId || '',
            title: '',
            taskType: MaintenanceTaskType.REPAIR,
            description: '',
            priority: MaintenanceTaskPriority.MEDIUM,
            assignedTo: '',
            isExternalContractor: false,
            externalContractorName: '',
            estimatedCost: '0',
        });
        onClose();
    };

    // Use all available rooms (filtering can be added later if needed)
    const availableRooms = roomsStore.rooms.filter(room => room?.status !== RoomStatus.MAINTENANCE);

    return (
        <Dialog open={open} onClose={handleClose} maxWidth={false} fullWidth PaperProps={{ sx: { borderRadius: 2, maxHeight: { xs: 'calc(100dvh - 24px)', sm: '90vh' }, m: { xs: 1.5, sm: 'auto' }, width: { xs: 'calc(100% - 24px)', sm: 600 }, maxWidth: { xs: 'calc(100% - 24px)', sm: 600 } } }}>
            <DialogTitle>สร้างงานซ่อมบำรุงใหม่</DialogTitle>
            <DialogContent>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
                    <FormControl fullWidth required>
                        <InputLabel>เลือกห้อง</InputLabel>
                        <Select
                            value={formData.roomId}
                            label="เลือกห้อง"
                            onChange={(e) => setFormData({ ...formData, roomId: e.target.value })}
                            disabled={!!preselectedRoomId}
                        >
                            {availableRooms.length === 0 ? (
                                <MenuItem value="" disabled>
                                    ไม่มีห้องพร้อมใช้งาน
                                </MenuItem>
                            ) : (
                                availableRooms.map((room: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                                    <MenuItem key={room.id} value={room.id}>
                                        ห้อง {room.number} - {room.roomType?.name || 'ไม่ระบุ'}
                                    </MenuItem>
                                ))
                            )}
                        </Select>
                    </FormControl>

                    <TextField
                        label="หัวข้องาน"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        fullWidth
                        required
                        placeholder="เช่น ซ่อมประตู, เปลี่ยนหลังคา"
                    />

                    <FormControl fullWidth required>
                        <InputLabel>ประเภทงาน</InputLabel>
                        <Select
                            value={formData.taskType}
                            label="ประเภทงาน"
                            onChange={(e) => setFormData({ ...formData, taskType: e.target.value as MaintenanceTaskType })}
                        >
                            <MenuItem value={MaintenanceTaskType.REPAIR}>ซ่อมแซม</MenuItem>
                            <MenuItem value={MaintenanceTaskType.PREVENTIVE}>บำรุงรักษาเชิงป้องกัน</MenuItem>
                            <MenuItem value={MaintenanceTaskType.INSPECTION}>ตรวจสอบ</MenuItem>
                            <MenuItem value={MaintenanceTaskType.REPLACEMENT}>เปลี่ยนอุปกรณ์</MenuItem>
                            <MenuItem value={MaintenanceTaskType.EMERGENCY}>ฉุกเฉิน</MenuItem>
                            <MenuItem value={MaintenanceTaskType.OTHER}>อื่นๆ</MenuItem>
                        </Select>
                    </FormControl>

                    <TextField
                        label="รายละเอียด"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        multiline
                        rows={3}
                        fullWidth
                        placeholder="อธิบายรายละเอียดของงาน"
                    />

                    <FormControl fullWidth required>
                        <InputLabel>ความสำคัญ</InputLabel>
                        <Select
                            value={formData.priority}
                            label="ความสำคัญ"
                            onChange={(e) => setFormData({ ...formData, priority: e.target.value as MaintenanceTaskPriority })}
                        >
                            <MenuItem value={MaintenanceTaskPriority.LOW}>ต่ำ</MenuItem>
                            <MenuItem value={MaintenanceTaskPriority.MEDIUM}>ปานกลาง</MenuItem>
                            <MenuItem value={MaintenanceTaskPriority.HIGH}>สูง</MenuItem>
                            <MenuItem value={MaintenanceTaskPriority.URGENT}>เร่งด่วน</MenuItem>
                        </Select>
                    </FormControl>

                    <FormControl fullWidth>
                        <InputLabel>ประเภทช่าง</InputLabel>
                        <Select
                            value={formData.isExternalContractor ? 'external' : 'internal'}
                            label="ประเภทช่าง"
                            onChange={(e) => {
                                const isExternal = e.target.value === 'external';
                                setFormData({
                                    ...formData,
                                    isExternalContractor: isExternal,
                                    assignedTo: isExternal ? '' : formData.assignedTo,
                                    externalContractorName: isExternal ? formData.externalContractorName : '',
                                });
                            }}
                        >
                            <MenuItem value="internal">ช่างภายใน (ในระบบ)</MenuItem>
                            <MenuItem value="external">ช่างภายนอก (รับเหมา)</MenuItem>
                        </Select>
                    </FormControl>

                    {!formData.isExternalContractor ? (
                        <FormControl fullWidth>
                            <InputLabel>มอบหมายให้ช่างภายใน</InputLabel>
                            <Select
                                value={formData.assignedTo}
                                label="มอบหมายให้ช่างภายใน"
                                onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                            >
                                <MenuItem value="">
                                    <em>ไม่มอบหมาย (ทำภายหลัง)</em>
                                </MenuItem>
                                {usersStore.maintenanceStaff.length === 0 ? (
                                    <MenuItem value="" disabled>
                                        ไม่มีช่างซ่อมบำรุงในระบบ
                                    </MenuItem>
                                ) : (
                                    usersStore.maintenanceStaff.map((user: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                                        <MenuItem key={user.id} value={user.id}>
                                            {user.name} ({user.email})
                                        </MenuItem>
                                    ))
                                )}
                            </Select>
                        </FormControl>
                    ) : (
                        <TextField
                            label="ชื่อช่างภายนอก / บริษัทรับเหมา"
                            value={formData.externalContractorName}
                            onChange={(e) => setFormData({ ...formData, externalContractorName: e.target.value })}
                            fullWidth
                            required
                            placeholder="ระบุชื่อช่างหรือบริษัทที่รับเหมา"
                            helperText="กรุณาระบุชื่อช่างภายนอกหรือบริษัทที่รับเหมางานนี้"
                        />
                    )}

                    <TextField
                        label="ค่าใช้จ่ายประมาณการ (บาท)"
                        value={formData.estimatedCost}
                        onChange={(e) => setFormData({ ...formData, estimatedCost: e.target.value })}
                        fullWidth
                        type="number"
                    />
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={handleClose} disabled={isSubmitting}>
                    ยกเลิก
                </Button>
                <Button
                    onClick={handleSubmit}
                    variant="contained"
                    disabled={!formData.roomId || !formData.title || isSubmitting}
                >
                    {isSubmitting ? 'กำลังสร้างงาน...' : 'สร้างงาน'}
                </Button>
            </DialogActions>

            {/* Confirm Dialog */}
            <DialogConfirm
                open={confirmDialog}
                action="create"
                title="ยืนยันการสร้างงาน"
                message="คุณต้องการสร้างงานซ่อมบำรุงนี้หรือไม่?"
                onClose={handleCancelSubmit}
                onSubmit={handleConfirmSubmit}
            />
        </Dialog>
    );
});

export default MaintenanceFormDialog;
