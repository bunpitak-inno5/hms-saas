import React, { useCallback, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { PageDto, VehicleOccupancyPageOptionsDto, VehicleOccupancyRowDto } from '@hms/shared';
import { useLoadingCounter } from '@/utils/useLoadingCounter';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import reportsService from '../Services/reportsService';
import VehicleOccupancyView from '../Views/VehicleOccupancyView';

const VehicleOccupancyController: React.FC = observer(() => {
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const fetchData = useCallback(async (params: VehicleOccupancyPageOptionsDto): Promise<PageDto<VehicleOccupancyRowDto>> => {
        return runPageLoad(async () => {
            return await reportsService.getVehicleOccupancy(params);
        });
    }, [runPageLoad]);

    return (
        <>
            <VehicleOccupancyView
                refreshTrigger={refreshTrigger}
                onFetchData={fetchData}
                onRefresh={() => setRefreshTrigger(prev => prev + 1)}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดรายงานรถเข้า-ออก..." />
        </>
    );
});

export default VehicleOccupancyController;

