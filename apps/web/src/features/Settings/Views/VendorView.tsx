import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { Vendor, CreateVendorDto } from '../Services/vendorService';
import { pageSubtitleSx } from '@/constants/pageTypography';
import VendorTable from '@/components/Settings/Vendors/VendorTable';
import VendorDialog from '@/components/Settings/Vendors/VendorDialog';
import { PageDto, PageOptionsDto } from '@hms/shared';

interface VendorViewProps {
    dialogOpen: boolean;
    selectedVendor: Vendor | null;
    onOpenDialog: (vendor?: Vendor) => void;
    onCloseDialog: () => void;
    onSubmit: (data: CreateVendorDto) => Promise<void>;
    onDelete: (id: string) => void;
    refreshTrigger: number;
    onFetchData: (params: PageOptionsDto) => Promise<PageDto<Vendor>>;
}

const VendorView: React.FC<VendorViewProps> = ({
    dialogOpen,
    selectedVendor,
    onOpenDialog,
    onCloseDialog,
    onSubmit,
    onDelete,
    refreshTrigger,
    onFetchData
}) => {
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
                    <Typography variant="h4"
                        gutterBottom
                        sx={{
                            fontWeight: 'bold',
                            color: 'text.primary',
                            mb: { xs: 0.75, md: 1 }
                        }}>
                        คู่ค้า
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        จัดการรายชื่อร้านค้าและซัพพลายเออร์
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => onOpenDialog()}
                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                >
                    เพิ่มรายการ
                </Button>
            </Box>

            <VendorTable
                refreshTrigger={refreshTrigger}
                onEdit={(vendor) => onOpenDialog(vendor)}
                onDelete={onDelete}
                onFetchData={onFetchData}
            />

            <VendorDialog
                open={dialogOpen}
                onClose={onCloseDialog}
                onSubmit={onSubmit}
                vendor={selectedVendor}
            />
        </Box>
    );
};

export default VendorView;
