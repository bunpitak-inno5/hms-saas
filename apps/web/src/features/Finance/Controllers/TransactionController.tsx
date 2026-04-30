import React, { useState } from 'react';
import { observer } from 'mobx-react-lite';
import TransactionView from '../Views/TransactionView';
import { transactionService, Transaction } from '../Services/transactionService';
import { PageDto, TransactionPageOptionsDto } from '@hms/shared';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const TransactionController: React.FC = observer(() => {
    const [refreshTrigger] = useState(0);

    const { isLoading, run } = useLoadingCounter();

    const fetchTransactions = React.useCallback(async (params: TransactionPageOptionsDto): Promise<PageDto<Transaction>> => {
        return await run(() => transactionService.getTransactions(params));
    }, [run]);

    return (
        <>
            <LoadingBackdrop open={isLoading} message="กำลังโหลดรายการรายรับ-รายจ่าย..." />
            <TransactionView
                refreshTrigger={refreshTrigger}
                onFetchData={fetchTransactions}
            />
        </>
    );
});

export default TransactionController;
