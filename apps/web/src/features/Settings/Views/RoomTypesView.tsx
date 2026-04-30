import React, { useState, useCallback } from 'react';
import {
    Box,
    Typography,
    Button,
    IconButton,
    Chip,
    Grid2,
    TextField,
    InputAdornment,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Search as SearchIcon,
} from '@mui/icons-material';
import type { RoomTypeResponseDto, PageOptionsDto, RoomTypePageOptionsDto, PageDto } from '@hms/shared';
import DialogConfirm from '@/components/DialogConfirm';
import { pageSubtitleSx } from '@/constants/pageTypography';
import { ServerTable, Column } from '@/components/common/ServerTable';

interface RoomTypesViewProps {
    onRefresh: () => void;
    onFetchData: (options: Omit<RoomTypePageOptionsDto, 'skip'>) => Promise<PageDto<RoomTypeResponseDto>>;
    onAdd: () => void;
    onEdit: (roomType: RoomTypeResponseDto) => void;
    onDelete: (id: string) => Promise<void>;
    refreshTrigger: number;
}

const RoomTypesView: React.FC<RoomTypesViewProps> = ({
    onRefresh,
    onFetchData,
    onAdd,
    onEdit,
    onDelete,
    refreshTrigger
}) => {
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [roomTypeToDelete, setRoomTypeToDelete] = useState<RoomTypeResponseDto | null>(null);
    const [searchCode, setSearchCode] = useState('');
    const [searchName, setSearchName] = useState('');
    const [filterCode, setFilterCode] = useState('');
    const [filterName, setFilterName] = useState('');

    const handleOpenDeleteDialog = (roomType: RoomTypeResponseDto) => {
        setRoomTypeToDelete(roomType);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (roomTypeToDelete) {
            await onDelete(roomTypeToDelete.id);
            setOpenDeleteDialog(false);
            setRoomTypeToDelete(null);
        }
    };

    const handleSearch = () => {
        setFilterCode(searchCode);
        setFilterName(searchName);
        onRefresh();
    };

    const fetchData = useCallback((options: PageOptionsDto) => {
        return onFetchData({ ...options, code: filterCode, name: filterName } as Omit<RoomTypePageOptionsDto, 'skip'>);
    }, [filterCode, filterName, onFetchData]);

    const filters = (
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
    );

    const columns: Column<RoomTypeResponseDto>[] = [
        {
            id: 'code',
            label: 'รหัส',
            minWidth: 80,
            render: (row) => <Typography variant="body2" fontWeight="bold">{row.code}</Typography>
        },
        {
            id: 'name',
            label: 'ชื่อ',
            minWidth: 150,
            render: (row) => <Typography variant="subtitle2" fontWeight="bold">{row.name}</Typography>
        },
        {
            id: 'description',
            label: 'คำอธิบาย',
            minWidth: 200,
            render: (row) => <Typography variant="body2" sx={{ maxWidth: 300 }}>{row.description || '-'}</Typography>
        },
        {
            id: 'amenities',
            label: 'สิ่งอำนวยความสะดวก',
            minWidth: 200,
            render: (row) => (
                <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    {(row.amenities || []).slice(0, 3).map((amenity: string) => (
                        <Chip key={amenity} label={amenity} size="small" variant="outlined" />
                    ))}
                    {(row.amenities || []).length > 3 && (
                        <Chip label={`+${(row.amenities || []).length - 3}`} size="small" variant="outlined" />
                    )}
                    {(!(row.amenities) || (row.amenities).length === 0) && (
                        <Typography variant="body2" color="text.secondary">-</Typography>
                    )}
                </Box>
            )
        },
        {
            id: 'basePrice',
            label: 'ราคาต่อคืน (บาท/คืน)',
            align: 'right',
            minWidth: 120,
            render: (row) => (
                <Typography variant="body2" fontWeight="bold" color="primary">
                    ฿{row.basePrice.toLocaleString()}
                </Typography>
            )
        },
        {
            id: 'temporaryPrice',
            label: 'ราคาชั่วคราว (บาท/3 ชม.)',
            align: 'right',
            minWidth: 120,
            render: (row) => (
                <Typography variant="body2" fontWeight="bold" color="info.main">
                    {row.temporaryPrice ? `฿${row.temporaryPrice.toLocaleString()}` : '-'}
                </Typography>
            )
        },
        {
            id: 'pricePerHour',
            label: 'ราคาต่อชั่วโมง (บาท/ชม.)',
            align: 'right',
            minWidth: 120,
            render: (row) => (
                <Typography variant="body2" fontWeight="bold" color="secondary">
                    {row.pricePerHour ? `฿${row.pricePerHour.toLocaleString()}` : '-'}
                </Typography>
            )
        },
        {
            id: 'createdAt',
            label: 'วันที่สร้าง',
            minWidth: 120,
            render: (row) => new Date(row.createdAt).toLocaleDateString('th-TH', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            })
        },
        {
            id: 'actions',
            label: 'การดำเนินการ',
            align: 'center',
            minWidth: 100,
            render: (row) => (
                <>
                    <IconButton size="small" onClick={() => onEdit(row)} color="primary">
                        <EditIcon />
                    </IconButton>
                    <IconButton size="small" onClick={() => handleOpenDeleteDialog(row)} color="error">
                        <DeleteIcon />
                    </IconButton>
                </>
            )
        }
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
                        จัดการประเภทห้องพัก
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        จัดการประเภทห้องพักและราคา
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={onAdd}
                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                >
                    เพิ่มรายการ
                </Button>
            </Box>

            <ServerTable
                columns={columns}
                fetchData={fetchData}
                refreshTrigger={refreshTrigger}
                filters={filters}
            />

            {/* Delete Confirmation Dialog */}
            <DialogConfirm
                open={openDeleteDialog}
                action="delete"
                title="ลบประเภทห้องพัก"
                message={`คุณแน่ใจหรือไม่ที่จะลบประเภทห้องพัก "${roomTypeToDelete?.name}"?`}
                onClose={() => setOpenDeleteDialog(false)}
                onSubmit={handleConfirmDelete}
            />
        </Box>
    );
};

export default RoomTypesView;
