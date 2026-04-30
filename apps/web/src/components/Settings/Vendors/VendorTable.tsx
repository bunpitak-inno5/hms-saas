import React, { useState, useCallback } from 'react';
import { Box, IconButton, Typography, TextField, InputAdornment, Button, Grid2 } from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon, Search as SearchIcon } from '@mui/icons-material';
import { Vendor } from '@/features/Settings/Services/vendorService';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import { PageOptionsDto, PageDto } from '@hms/shared';

interface VendorTableProps {
    refreshTrigger?: number;
    onEdit: (vendor: Vendor) => void;
    onDelete: (id: string) => void;
    onFetchData: (params: PageOptionsDto) => Promise<PageDto<Vendor>>;
}

const VendorTable: React.FC<VendorTableProps> = ({ refreshTrigger: externalRefreshTrigger = 0, onEdit, onDelete, onFetchData }) => {
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeSearch, setActiveSearch] = useState('');

    const handleSearch = () => {
        setActiveSearch(searchQuery);
        setRefreshTrigger(prev => prev + 1);
    };

    const fetchData = useCallback(async (pageOptions: PageOptionsDto): Promise<PageDto<Vendor>> => {
        const skip = ((pageOptions.page || 1) - 1) * (pageOptions.take || 10);
        return await onFetchData({
            ...pageOptions,
            skip,
            q: activeSearch || undefined,
        });
    }, [activeSearch, onFetchData]);

    const combinedRefreshTrigger = externalRefreshTrigger + refreshTrigger;

    const columns: TableColumn<Vendor>[] = [
        {
            id: 'name',
            label: 'ชื่อร้านค้า/บริษัท',
            minWidth: 200,
            render: (row) => (
                <Box>
                    <Typography variant="body2" fontWeight="medium">
                        {row.name}
                    </Typography>
                    {row.taxId && (
                        <Typography variant="caption" color="text.secondary">
                            Tax ID: {row.taxId}
                        </Typography>
                    )}
                </Box>
            ),
        },
        {
            id: 'contactName',
            label: 'ผู้ติดต่อ',
            minWidth: 150,
            render: (row) => row.contactName || '-',
        },
        {
            id: 'phone',
            label: 'เบอร์โทรศัพท์',
            minWidth: 120,
            render: (row) => row.phone || '-',
        },
        {
            id: 'email',
            label: 'อีเมล',
            minWidth: 150,
            render: (row) => row.email || '-',
        },
        {
            id: 'actions',
            label: 'จัดการ',
            minWidth: 100,
            align: 'right',
            render: (row) => (
                <Box>
                    <IconButton
                        size="small"
                        onClick={() => onEdit(row)}
                        color="primary"
                    >
                        <EditIcon />
                    </IconButton>
                    <IconButton
                        size="small"
                        onClick={() => onDelete(row.id)}
                        color="error"
                    >
                        <DeleteIcon />
                    </IconButton>
                </Box>
            ),
        },
    ];

    return (
        <ServerTable
            columns={columns}
            fetchData={fetchData}
            refreshTrigger={combinedRefreshTrigger}
            filters={
                <Grid2 container spacing={2} sx={{ mb: 3, alignItems: 'flex-end' }}>
                    <Grid2 size={{ xs: 12, sm: 6, md: 4 }}>
                        <TextField
                            fullWidth
                            size="medium"
                            placeholder="ค้นหาชื่อ, ผู้ติดต่อ, เบอร์โทร..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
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
                        size={{ xs: 12, sm: 12, md: 8 }}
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
    );
};

export default VendorTable;
