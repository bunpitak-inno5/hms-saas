import React, { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import {
    Box,
    Typography,
} from '@mui/material';
import { pageSubtitleSx } from '@/constants/pageTypography';
import PeriodSelector, { PeriodType } from '@/components/common/PeriodSelector';
import { startOfMonth, startOfYear, subMonths, subYears, } from 'date-fns';

import SummaryCards from '@/components/Reports/RevenueReport/SummaryCards';
import TrendChart from '@/components/Reports/RevenueReport/TrendChart';
import TransactionTable from '@/components/Transactions/TransactionTable';
import TransactionDetailDialog from '@/components/Transactions/TransactionDetailDialog';
import { Transaction } from '@/features/Finance/Services/transactionService';
import { RevenueReportQueryDto, PageDto, TransactionPageOptionsDto } from '@hms/shared';
import { revenueReportStore } from '@/stores';

interface RevenueReportViewProps {
    onFetchReport: (query: RevenueReportQueryDto) => Promise<void>;
    onFetchTransactions: (params: TransactionPageOptionsDto) => Promise<PageDto<Transaction>>;
}

const RevenueReportView: React.FC<RevenueReportViewProps> = observer(({ onFetchReport, onFetchTransactions }) => {
    const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
    const [detailDialogOpen, setDetailDialogOpen] = useState(false);

    const predefinedOptions = [
        { value: 'today', label: 'วันนี้' },
        { value: 'thisMonth', label: 'เดือนนี้' },
        { value: 'lastMonth', label: 'เดือนที่แล้ว' },
        { value: 'last3Months', label: '3 เดือนล่าสุด' },
        { value: 'thisYear', label: 'ปีนี้' },
        { value: 'lastYear', label: 'ปีที่แล้ว' },
    ];

    const [startDate, setStartDate] = useState<Date>(startOfMonth(new Date()));
    const [endDate, setEndDate] = useState<Date>(new Date());
    const [periodType, setPeriodType] = useState<PeriodType>('thisMonth');

    // Format dates as YYYY-MM-DD in local timezone
    const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const handleRowClick = (transaction: Transaction) => {
        setSelectedTransaction(transaction);
        setDetailDialogOpen(true);
    };

    useEffect(() => {
        // Fetch report data on mount
        onFetchReport({
            startDate: formatDate(startDate),
            endDate: formatDate(endDate)
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handlePeriodTypeChange = (type: PeriodType) => {
        let newStartDate: Date;
        let newEndDate: Date = new Date();

        switch (type) {
            case 'today':
                newStartDate = new Date();
                newStartDate.setHours(0, 0, 0, 0);
                newEndDate = new Date();
                newEndDate.setHours(23, 59, 59, 999);
                break;
            case 'thisMonth':
                newStartDate = startOfMonth(new Date());
                break;
            case 'lastMonth':
                newStartDate = startOfMonth(subMonths(new Date(), 1));
                newEndDate = new Date(newStartDate.getFullYear(), newStartDate.getMonth() + 1, 0);
                break;
            case 'last3Months':
                newStartDate = startOfMonth(subMonths(new Date(), 2));
                break;
            case 'thisYear':
                newStartDate = startOfYear(new Date());
                break;
            case 'lastYear':
                newStartDate = startOfYear(subYears(new Date(), 1));
                newEndDate = new Date(newStartDate.getFullYear(), 11, 31);
                break;
            default:
                return;
        }

        setPeriodType(type);
        setStartDate(newStartDate);
        setEndDate(newEndDate);

        onFetchReport({
            startDate: formatDate(newStartDate),
            endDate: formatDate(newEndDate)
        });
    };

    const handleApplyCustomRange = (from: string | undefined, to: string | undefined) => {
        if (from && to) {
            const fromDate = new Date(from);
            const toDate = new Date(to);

            // Check if it's a single day selection
            if (from === to) {
                fromDate.setHours(0, 0, 0, 0);
                toDate.setHours(23, 59, 59, 999);
            }

            setPeriodType('custom');
            setStartDate(fromDate);
            setEndDate(toDate);
            onFetchReport({
                startDate: from,
                endDate: to
            });
        }
    };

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
            {/* Header */}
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
                    <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold' }}>
                        รายงานรายได้
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        วิเคราะห์รายรับ-รายจ่าย และกำไรของโรงแรม
                    </Typography>
                </Box>
                <Box sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' }, width: { xs: '100%', sm: 'auto' } }}>
                    <PeriodSelector
                        predefinedOptions={predefinedOptions}
                        selectedPeriodType={periodType}
                        onPeriodTypeChange={handlePeriodTypeChange}
                        onApplyCustomRange={handleApplyCustomRange}
                    />
                </Box>
            </Box>

            {/* Report Content */}
            {revenueReportStore.summary && (
                <>
                    {/* Summary Cards */}
                    <Box sx={{ mb: { xs: 1, sm: 1.25, md: 2 } }}>
                        <SummaryCards summary={revenueReportStore.summary} />
                    </Box>

                    {/* Trend Chart */}
                    <Box sx={{ mb: { xs: 1, sm: 1.25, md: 2 } }}>
                        <TrendChart dailyData={revenueReportStore.dailyData} />
                    </Box>

                    <Box sx={{ mb: { xs: 1, sm: 1.25, md: 2 } }}>
                        <TransactionTable
                            onRowClick={handleRowClick}
                            onFetchData={onFetchTransactions}
                            startDate={startDate}
                            endDate={endDate}
                            reportMode
                        />
                    </Box>
                </>
            )}

            {/* Transaction Detail Dialog */}
            <TransactionDetailDialog
                open={detailDialogOpen}
                onClose={() => setDetailDialogOpen(false)}
                transaction={selectedTransaction}
            />
        </Box>
    );
});

export default RevenueReportView;
