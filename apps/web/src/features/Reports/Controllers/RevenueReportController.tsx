import React from 'react';
import { observer } from 'mobx-react-lite';
import RevenueReportView from '../Views/RevenueReportView';
import reportsService from '../Services/reportsService';
import { transactionService, Transaction, TransactionCategory } from '@/features/Finance/Services/transactionService';
import type { RevenueReportQueryDto, PageDto, TransactionPageOptionsDto } from '@hms/shared';
import { revenueReportStore } from '@/stores';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const RevenueReportController: React.FC = observer(() => {
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();

    const fetchRevenueReport = React.useCallback(async (query: RevenueReportQueryDto) => {
        return runPageLoad(async () => {
            try {
                const data = await reportsService.getRevenueReport(query);
                revenueReportStore.setReportData(data);
            } catch (error) {
                console.error('Failed to fetch revenue report:', error);
                throw error;
            }
        });
    }, [runPageLoad]);

    const fetchTransactions = React.useCallback(async (params: TransactionPageOptionsDto): Promise<PageDto<Transaction>> => {
        return runPageLoad(async () => {
            if (params.category === TransactionCategory.TRANSACTION) {
                params.category = undefined;
            }
            return await transactionService.getTransactions(params);
        });
    }, [runPageLoad]);

    return (
        <>
            <RevenueReportView
                onFetchReport={fetchRevenueReport}
                onFetchTransactions={fetchTransactions}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดรายงานรายได้..." />
        </>
    );
});

export default RevenueReportController;
