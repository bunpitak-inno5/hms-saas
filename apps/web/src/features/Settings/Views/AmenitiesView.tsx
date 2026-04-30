import React, { useState, useCallback } from 'react';
import {
    Box,
    Typography,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Grid2,
    IconButton,
    InputAdornment,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Search as SearchIcon,
} from '@mui/icons-material';
import type { AmenityMasterResponseDto, CreateAmenityMasterDto, UpdateAmenityMasterDto, AmenityMasterPageOptionsDto, PageDto, PageOptionsDto } from '@hms/shared';
import DialogConfirm from '@/components/DialogConfirm';
import { pageSubtitleSx } from '@/constants/pageTypography';
import { tokenStorage } from '@/utils/tokenStorage';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

interface AmenitiesViewProps {
    onRefresh: () => void;
    onFetchData: (params: Omit<AmenityMasterPageOptionsDto, 'skip'> & Record<string, unknown>) => Promise<PageDto<AmenityMasterResponseDto>>;
    onCreate: (data: CreateAmenityMasterDto) => Promise<AmenityMasterResponseDto>;
    onUpdate: (id: string, data: UpdateAmenityMasterDto) => Promise<AmenityMasterResponseDto>;
    onDelete: (id: string) => Promise<void>;
    refreshTrigger?: number;
}

const AmenitiesView: React.FC<AmenitiesViewProps> = ({
    onRefresh,
    onFetchData,
    onCreate,
    onUpdate,
    onDelete,
    refreshTrigger = 0,
}) => {
    const [openDialog, setOpenDialog] = useState(false);
    const [openSaveConfirm, setOpenSaveConfirm] = useState(false);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [editingItem, setEditingItem] = useState<AmenityMasterResponseDto | null>(null);
    const [deletingItem, setDeletingItem] = useState<AmenityMasterResponseDto | null>(null);
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        description: '',
    });
    const userData = tokenStorage.getUser();

    // Search state
    const [searchCode, setSearchCode] = useState('');
    const [searchName, setSearchName] = useState('');

    // Active filters
    const [activeFilters, setActiveFilters] = useState({
        code: '',
        name: '',
    });

    const handleSearch = () => {
        setActiveFilters({
            code: searchCode,
            name: searchName,
        });
    };

    const fetchData = useCallback(async (pageOptions: PageOptionsDto): Promise<PageDto<AmenityMasterResponseDto>> => {
        return onFetchData({
            ...pageOptions,
            isAll: false,
            code: activeFilters.code || undefined,
            name: activeFilters.name || undefined,
        } as Omit<AmenityMasterPageOptionsDto, 'skip'> & Record<string, unknown>);
    }, [activeFilters, onFetchData]);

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
        try {
            if (editingItem) {
                await onUpdate(editingItem.id, formData);
            } else {
                await onCreate({
                    ...formData,
                    hotelId: userData?.hotelId || '',
                });
            }
            handleCloseDialog();
            onRefresh();
        } catch (error) {
            console.error('Failed to save amenity:', error);
        }
    };

    const handleOpenDeleteDialog = (item: AmenityMasterResponseDto) => {
        setDeletingItem(item);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (deletingItem) {
            try {
                await onDelete(deletingItem.id);
                setOpenDeleteDialog(false);
                setDeletingItem(null);
                onRefresh();
            } catch (error) {
                console.error('Failed to delete amenity:', error);
            }
        }
    };

    const columns: TableColumn<AmenityMasterResponseDto>[] = [
        {
            id: 'code',
            label: 'รหัส',
            minWidth: 100,
            render: (row) => (
                <Typography variant="body2" fontWeight="medium">
                    {row.code}
                </Typography>
            ),
        },
        {
            id: 'name',
            label: 'ชื่อสิ่งอำนวยความสะดวก',
            minWidth: 200,
            render: (row) => (
                <Typography variant="body2">
                    {row.name}
                </Typography>
            ),
        },
        {
            id: 'description',
            label: 'คำอธิบาย',
            minWidth: 250,
            render: (row) => (
                <Typography variant="body2" color="text.secondary">
                    {row.description || '-'}
                </Typography>
            ),
        },
        {
            id: 'createdAt',
            label: 'วันที่สร้าง',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2" color="text.secondary">
                    {format(new Date(row.createdAt), 'dd MMM yyyy', { locale: th })}
                </Typography>
            ),
        },
        {
            id: 'actions',
            label: 'การดำเนินการ',
            minWidth: 100,
            align: 'right',
            render: (row) => (
                <Box>
                    <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(row)}
                        color="primary"
                    >
                        <EditIcon />
                    </IconButton>
                    <IconButton
                        size="small"
                        onClick={() => handleOpenDeleteDialog(row)}
                        color="error"
                    >
                        <DeleteIcon />
                    </IconButton>
                </Box>
            ),
        },
    ];

    return (
        <Box
            sx={{
                width: '100%',
                maxWidth: 'none',
                p: { xs: 1, md: 2 },
                bgcolor: 'background.default',
                minHeight: '100vh',
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: 'space-between',
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    gap: { xs: 1.5, sm: 2 },
                    mb: { xs: 3, md: 4 },
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 'bold', mb: { xs: 0.75, md: 1 } }}>
                        จัดการสิ่งอำนวยความสะดวก
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        จัดการข้อมูลสิ่งอำนวยความสะดวกในห้องพัก
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => handleOpenDialog()}
                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                >
                    เพิ่มรายการ
                </Button>
            </Box>

            <ServerTable
                columns={columns}
                fetchData={fetchData}
                refreshTrigger={refreshTrigger}
                filters={
                    <Grid2 container spacing={2} sx={{ mb: 3, alignItems: 'flex-end' }}>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <TextField
                                fullWidth
                                size="medium"
                                placeholder="ค้นหาด้วยรหัส..."
                                value={searchCode}
                                onChange={(e) => setSearchCode(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon color="action" sx={{ mr: 1 }} />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <TextField
                                fullWidth
                                size="medium"
                                placeholder="ค้นหาด้วยชื่อ..."
                                value={searchName}
                                onChange={(e) => setSearchName(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon color="action" sx={{ mr: 1 }} />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Grid2>
                        <Grid2
                            size={{ xs: 12, sm: 12, md: 6 }}
                            sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}
                        >
                            <Button
                                variant="contained"
                                startIcon={<SearchIcon />}
                                onClick={handleSearch}
                                sx={{
                                    minWidth: { xs: 0, md: 100 },
                                    width: { xs: '100%', md: 'auto' },
                                    alignSelf: 'flex-end',
                                }}
                            >
                                ค้นหา
                            </Button>
                        </Grid2>
                    </Grid2>
                }
            />

            {/* Add/Edit Dialog */}
            <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
                <DialogTitle>
                    {editingItem ? 'แก้ไขสิ่งอำนวยความสะดวก' : 'เพิ่มสิ่งอำนวยความสะดวก'}
                </DialogTitle>
                <DialogContent>
                    <Grid2 container spacing={3} sx={{ mt: 1 }}>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="รหัส (ไม่ระบุจะสร้างอัตโนมัติ)"
                                value={formData.code}
                                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                fullWidth
                                placeholder="เช่น AM-001 (หรือเว้นว่างให้ระบบสร้างให้)"
                                helperText="ไม่ระบุจะสร้างเป็น AM-XXX อัตโนมัติ"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="ชื่อสิ่งอำนวยความสะดวก"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                fullWidth
                                required
                                placeholder="เช่น เครื่องปรับอากาศ, ตู้เย็น"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="คำอธิบาย"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                fullWidth
                                multiline
                                rows={3}
                                placeholder="รายละเอียดเพิ่มเติม..."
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
                action={editingItem ? "edit" : "create"}
                title={editingItem ? "แก้ไขสิ่งอำนวยความสะดวก" : "เพิ่มสิ่งอำนวยความสะดวก"}
                message={editingItem ? `คุณต้องการแก้ไขข้อมูล "${formData.name}" หรือไม่?` : `คุณต้องการเพิ่ม "${formData.name}" หรือไม่?`}
                onClose={() => setOpenSaveConfirm(false)}
                onSubmit={handleSave}
            />

            {/* Delete Confirmation Dialog */}
            <DialogConfirm
                open={openDeleteDialog}
                action="delete"
                title="ลบสิ่งอำนวยความสะดวก"
                message={`คุณแน่ใจหรือไม่ที่จะลบ "${deletingItem?.name}"?`}
                onClose={() => {
                    setOpenDeleteDialog(false);
                    setDeletingItem(null);
                }}
                onSubmit={handleConfirmDelete}
            />
        </Box>
    );
};

export default AmenitiesView;
