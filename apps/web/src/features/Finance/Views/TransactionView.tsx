import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { Transaction } from '../Services/transactionService';
import { PageDto, TransactionPageOptionsDto } from '@hms/shared';
import { pageSubtitleSx } from '@/constants/pageTypography';
import TransactionTable from '@/components/Transactions/TransactionTable';
import TransactionDetailDialog from '@/components/Transactions/TransactionDetailDialog';

interface TransactionViewProps {
    refreshTrigger: number;
    onFetchData: (params: TransactionPageOptionsDto) => Promise<PageDto<Transaction>>;
}

const TransactionView: React.FC<TransactionViewProps> = ({
    refreshTrigger,
    onFetchData
}) => {
    const navigate = useNavigate();
    const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
    const [detailDialogOpen, setDetailDialogOpen] = useState(false);

    const handleRowClick = (transaction: Transaction) => {
        setSelectedTransaction(transaction);
        setDetailDialogOpen(true);
    };

    return (
        <Box sx={{
            width: '100%',
            maxWidth: 'none',
            p: { xs: 1, md: 2 },
            bgcolor: 'background.default',
            minHeight: '100vh'
        }}>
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
                        รายรับ-รายจ่ายอื่นๆ
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        บันทึกและตรวจสอบรายการทางการเงินทั้งหมด
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => navigate('/transactions/create')}
                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                >
                    บันทึกรายรับ/รายจ่าย
                </Button>
            </Box>

            <TransactionTable
                refreshTrigger={refreshTrigger}
                onRowClick={handleRowClick}
                onFetchData={onFetchData}
            />

            <TransactionDetailDialog
                open={detailDialogOpen}
                onClose={() => setDetailDialogOpen(false)}
                transaction={selectedTransaction}
            />
        </Box>
    );
};

export default TransactionView;
