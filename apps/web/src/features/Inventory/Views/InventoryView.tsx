import React from 'react';
import { Box, Tab, Tabs, Typography } from '@mui/material';
import {
    Inventory2 as InventoryIcon,
    History as HistoryIcon,
} from '@mui/icons-material';
import StockBalanceTable from '@/components/Inventory/StockBalanceTable';
import StockHistoryTable from '@/components/Inventory/StockHistoryTable';
import {
    ProductPageOptionsDto,
    AdjustStockDto,
    StockMovementPageOptionsDto,
    PageDto,
    ProductResponseDto,
    StockMovementDto
} from '@hms/shared';
import { pageSubtitleSx } from '@/constants/pageTypography';


interface InventoryViewProps {
    currentTab: number;
    onTabChange: (event: React.SyntheticEvent, newValue: number) => void;
    onFetchStockBalance: (pageOptions: Omit<ProductPageOptionsDto, 'skip'>) => Promise<PageDto<ProductResponseDto>>;
    onFetchStockHistory: (pageOptions: Omit<StockMovementPageOptionsDto, 'skip'>) => Promise<PageDto<StockMovementDto>>;
    onFetchProducts: () => Promise<ProductResponseDto[]>;
    onAdjustStock: (data: AdjustStockDto) => Promise<void>;
}

const InventoryView: React.FC<InventoryViewProps> = ({
    currentTab,
    onTabChange,
    onFetchStockBalance,
    onFetchStockHistory,
    onFetchProducts,
    onAdjustStock
}) => {
    return (
        <Box
            sx={{
                width: '100%',
                maxWidth: 'none',
                p: { xs: 1, md: 2 },
                bgcolor: 'background.default',
                minHeight: '100vh'
            }}
        >
            {/* Header */}
            <Box sx={{ mb: { xs: 3, md: 4 }, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="h4"
                        gutterBottom
                        sx={{
                            fontWeight: 'bold',
                            color: 'text.primary',
                            mb: { xs: 0.75, md: 1 }
                        }}
                    >
                        คลังสินค้า
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        จัดการสต็อกสินค้า ตรวจสอบยอดคงเหลือ และดูประวัติการเคลื่อนไหว
                    </Typography>
                </Box>
            </Box>

            {/* Tabs */}
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: { xs: 2, md: 3 } }}>
                <Tabs
                    value={currentTab}
                    onChange={onTabChange}
                    sx={{
                        '& .MuiTab-root': {
                            textTransform: 'none',
                            minHeight: 48,
                        },
                    }}
                >
                    <Tab
                        label="สินค้าคงเหลือ"
                        icon={<InventoryIcon />}
                        iconPosition="start"
                    />
                    <Tab
                        label="ประวัติการเคลื่อนไหว"
                        icon={<HistoryIcon />}
                        iconPosition="start"
                    />
                </Tabs>
            </Box>

            {/* Content */}
            <Box>
                {currentTab === 0 && (
                    <StockBalanceTable
                        onFetchData={onFetchStockBalance}
                        onAdjustStock={onAdjustStock}
                    />
                )}
                {currentTab === 1 && (
                    <StockHistoryTable
                        onFetchData={onFetchStockHistory}
                        onFetchProducts={onFetchProducts}
                    />
                )}
            </Box>
        </Box>
    );
};

export default InventoryView;
