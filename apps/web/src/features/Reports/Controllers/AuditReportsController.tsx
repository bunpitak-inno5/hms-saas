import React, { useCallback, useState } from 'react';
import { observer } from 'mobx-react-lite';
import AuditReportView from '../Views/AuditReportView';
import reportsService from '../Services/reportsService';
import type { AuditLogPageOptionsDto } from '@hms/shared';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const AuditReportsController: React.FC = observer(() => {
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [refreshTrigger] = useState(0);

    const handleFetchData = useCallback(async (params: AuditLogPageOptionsDto) => {
        return runPageLoad(async () => {
            return await reportsService.getAuditLogs(params);
        });
    }, [runPageLoad]);

    return (
        <>
            <AuditReportView
                refreshTrigger={refreshTrigger}
                onFetchData={handleFetchData}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดบันทึกการใช้งาน..." />
        </>
    );
});

export default AuditReportsController;
