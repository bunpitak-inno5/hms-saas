import React from 'react';
import { Box, Typography } from '@mui/material';
import { PageDto, VehicleOccupancyPageOptionsDto, VehicleOccupancyRowDto } from '@hms/shared';
import { pageSubtitleSx } from '@/constants/pageTypography';
import VehicleOccupancyTable from '@/components/Reports/VehicleOccupancyTable';

interface VehicleOccupancyViewProps {
    refreshTrigger: number;
    onFetchData: (params: VehicleOccupancyPageOptionsDto) => Promise<PageDto<VehicleOccupancyRowDto>>;
    onRefresh?: () => void;
}

const VehicleOccupancyView: React.FC<VehicleOccupancyViewProps> = ({
    refreshTrigger,
    onFetchData,
    onRefresh,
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
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    justifyContent: 'space-between',
                    gap: { xs: 1.5, sm: 2 },
                    mb: { xs: 3, md: 4 },
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="h4"
                        sx={{
                            fontWeight: 'bold',
                            color: 'text.primary',
                            mb: { xs: 0.5, md: 1 },
                            fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2rem' },
                        }}
                    >
                        รายงานรถเข้า-ออก
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        ตรวจสอบรถที่เข้า-ออก และรถที่ยังอยู่ภายในโรงแรมตามช่วงวันที่
                    </Typography>
                </Box>
            </Box>

            <VehicleOccupancyTable
                refreshTrigger={refreshTrigger}
                onFetchData={onFetchData}
                onRefresh={onRefresh}
            />
        </Box>
    );
};

export default VehicleOccupancyView;

