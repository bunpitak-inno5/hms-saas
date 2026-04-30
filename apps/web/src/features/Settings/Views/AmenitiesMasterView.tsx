import React, { useState } from 'react';
import {
    Box,
    Typography,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Grid2,
    IconButton,
    CircularProgress,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Refresh as RefreshIcon,
} from '@mui/icons-material';
import type {
    AmenityMasterResponseDto,
    CreateAmenityMasterDto,
    UpdateAmenityMasterDto,
} from '@hms/shared';
import DialogConfirm from '@/components/DialogConfirm';
import { pageSubtitleSx } from '@/constants/pageTypography';
import { tokenStorage } from '@/utils/tokenStorage';

interface AmenitiesMasterViewProps {
    amenities: AmenityMasterResponseDto[];
    loading: boolean;
    onRefresh: () => void;
    onCreate: (data: CreateAmenityMasterDto) => Promise<AmenityMasterResponseDto>;
    onUpdate: (id: string, data: UpdateAmenityMasterDto) => Promise<AmenityMasterResponseDto>;
    onDelete: (id: string) => Promise<void>;
}

const AmenitiesMasterView: React.FC<AmenitiesMasterViewProps> = ({
    amenities,
    loading,
    onRefresh,
    onCreate,
    onUpdate,
    onDelete,
}) => {
    const [openDialog, setOpenDialog] = useState(false);
    const [openSaveConfirm, setOpenSaveConfirm] = useState(false);
    const [editingItem, setEditingItem] = useState<AmenityMasterResponseDto | null>(null);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [itemToDelete, setItemToDelete] = useState<AmenityMasterResponseDto | null>(null);
    const [formData, setFormData] = useState<Omit<CreateAmenityMasterDto, 'hotelId'>>({
        code: '',
        name: '',
        description: '',
    });

    const handleOpenDialog = (item?: AmenityMasterResponseDto) => {
        if (item) {
            setEditingItem(item);
            setFormData({
                code: item.code,
                name: item.name,
                description: item.description || '',
            });
        } else {
            setEditingItem(null);
            setFormData({
                code: '',
                name: '',
                description: '',
            });
        }
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setEditingItem(null);
        setOpenSaveConfirm(false);
    };

    const handleOpenSaveConfirm = () => {
        if (!formData.name) {
            return;
        }
        setOpenSaveConfirm(true);
    };

    const handleSave = async () => {
        const hotelId = tokenStorage.getUser()?.hotelId;
        if (!hotelId) return;

        if (editingItem) {
            const updateData: UpdateAmenityMasterDto = {
                code: formData.code || undefined,
                name: formData.name,
                description: formData.description || undefined,
            };
            await onUpdate(editingItem.id, updateData);
        } else {
            if (!formData.name) {
                return;
            }
            await onCreate({ ...formData, hotelId });
        }
        handleCloseDialog();
    };

    const handleOpenDeleteDialog = (item: AmenityMasterResponseDto) => {
        setItemToDelete(item);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (itemToDelete) {
            await onDelete(itemToDelete.id);
            setOpenDeleteDialog(false);
            setItemToDelete(null);
        }
    };

    return (
        <Box sx={{ p: 3 }}>
            <Box sx={{ mb: 4 }}>
                <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold' }}>
                    จัดการสิ่งอำนวยความสะดวก
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                    จัดการรายการสิ่งอำนวยความสะดวกในห้องพัก (WiFi, AC, TV, ฯลฯ)
                </Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
                <Button
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={onRefresh}
                    disabled={loading}
                >
                    รีเฟรช
                </Button>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => handleOpenDialog()}
                >
                    เพิ่มรายการ
                </Button>
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <TableContainer
                    component={Paper}
                    elevation={0}
                    sx={{
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        overflow: 'hidden',
                    }}
                >
                    <Table>
                        <TableHead>
                            <TableRow sx={{ bgcolor: 'action.hover' }}>
                                <TableCell sx={{ fontWeight: 'bold' }}>รหัส</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }}>ชื่อรายการ</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }}>คำอธิบาย</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }}>วันที่สร้าง</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }}>การดำเนินการ</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {!amenities || !Array.isArray(amenities) || amenities.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                                        <Typography variant="body2" color="text.secondary">
                                            ไม่มีข้อมูลสิ่งอำนวยความสะดวก
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                amenities.map((item) => (
                                    <TableRow
                                        key={item.id}
                                        sx={{
                                            '&:hover': {
                                                bgcolor: 'action.hover',
                                            },
                                        }}
                                    >
                                        <TableCell>
                                            <Typography variant="body2" fontWeight="medium">
                                                {item.code}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="subtitle2" fontWeight="bold">
                                                {item.name}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" color="text.secondary">
                                                {item.description || '-'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            {new Date(item.createdAt).toLocaleDateString('th-TH', {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric',
                                            })}
                                        </TableCell>
                                        <TableCell>
                                            <IconButton
                                                size="small"
                                                onClick={() => handleOpenDialog(item)}
                                                color="primary"
                                            >
                                                <EditIcon />
                                            </IconButton>
                                            <IconButton
                                                size="small"
                                                onClick={() => handleOpenDeleteDialog(item)}
                                                color="error"
                                            >
                                                <DeleteIcon />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            {/* Add/Edit Dialog */}
            <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
                <DialogTitle>
                    {editingItem ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่'}
                </DialogTitle>
                <DialogContent>
                    <Grid2 container spacing={2} sx={{ mt: 1 }}>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="รหัสรายการ (ไม่ระบุจะสร้างอัตโนมัติ)"
                                value={formData.code}
                                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                fullWidth
                                placeholder="เช่น AM-001"
                                helperText="ไม่ระบุจะสร้างเป็น AM-001, AM-002 อัตโนมัติ"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="ชื่อรายการ"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                fullWidth
                                required
                                placeholder="เช่น WiFi, เครื่องปรับอากาศ"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="คำอธิบาย"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                fullWidth
                                multiline
                                rows={2}
                                placeholder="รายละเอียดเพิ่มเติม (ถ้ามี)"
                            />
                        </Grid2>
                    </Grid2>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>ยกเลิก</Button>
                    <Button
                        onClick={handleOpenSaveConfirm}
                        variant="contained"
                        disabled={!formData.name}
                    >
                        {editingItem ? 'อัปเดต' : 'สร้าง'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Save Confirmation Dialog */}
            <DialogConfirm
                open={openSaveConfirm}
                action={editingItem ? 'edit' : 'create'}
                title={editingItem ? 'แก้ไขรายการ' : 'เพิ่มรายการ'}
                message={
                    editingItem
                        ? `คุณต้องการแก้ไขรายการ "${formData.name}" หรือไม่?`
                        : `คุณต้องการเพิ่มรายการ "${formData.name}" หรือไม่?`
                }
                onClose={() => setOpenSaveConfirm(false)}
                onSubmit={handleSave}
            />

            {/* Delete Confirmation Dialog */}
            <DialogConfirm
                open={openDeleteDialog}
                action="delete"
                title="ลบรายการ"
                message={`คุณแน่ใจหรือไม่ที่จะลบรายการ "${itemToDelete?.name}"?`}
                onClose={() => setOpenDeleteDialog(false)}
                onSubmit={handleConfirmDelete}
            />
        </Box>
    );
};

export default AmenitiesMasterView;
