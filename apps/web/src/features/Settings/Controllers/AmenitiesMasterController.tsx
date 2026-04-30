import React, { useCallback, useState } from 'react';
import { useSnackbar } from 'notistack';
import type { CreateAmenityMasterDto, UpdateAmenityMasterDto, AmenityMasterResponseDto } from '@hms/shared';
import AmenitiesView from '@/features/Settings/Views/AmenitiesView';
import { amenitiesMasterService } from '../Services/amenitiesMasterService';
import type { AmenityMasterPageOptionsDto, PageDto } from '@hms/shared';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const AmenitiesMasterController: React.FC = () => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleRefresh = useCallback(() => {
        setRefreshTrigger((prev) => prev + 1);
    }, []);

    const handleCreate = useCallback(async (data: CreateAmenityMasterDto): Promise<AmenityMasterResponseDto> => {
        return runPageLoad(async () => {
            try {
                const newAmenity = await amenitiesMasterService.create(data);
                enqueueSnackbar('เพิ่มสิ่งอำนวยความสะดวกสำเร็จ', { variant: 'success' });
                handleRefresh();
                return newAmenity;
            } catch (error) {
                enqueueSnackbar('ไม่สามารถเพิ่มสิ่งอำนวยความสะดวกได้', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, handleRefresh, runPageLoad]);

    const handleUpdate = useCallback(async (id: string, data: UpdateAmenityMasterDto): Promise<AmenityMasterResponseDto> => {
        return runPageLoad(async () => {
            try {
                const updatedAmenity = await amenitiesMasterService.update(id, data);
                enqueueSnackbar('อัปเดตสิ่งอำนวยความสะดวกสำเร็จ', { variant: 'success' });
                handleRefresh();
                return updatedAmenity;
            } catch (error) {
                enqueueSnackbar('ไม่สามารถอัปเดตสิ่งอำนวยความสะดวกได้', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, handleRefresh, runPageLoad]);

    const handleDelete = useCallback(async (id: string): Promise<void> => {
        return runPageLoad(async () => {
            try {
                await amenitiesMasterService.delete(id);
                enqueueSnackbar('ลบสิ่งอำนวยความสะดวกสำเร็จ', { variant: 'success' });
                handleRefresh();
            } catch (error) {
                enqueueSnackbar('ไม่สามารถลบสิ่งอำนวยความสะดวกได้', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, handleRefresh, runPageLoad]);

    const handleFetchData = useCallback(async (params: Omit<AmenityMasterPageOptionsDto, 'skip'>): Promise<PageDto<AmenityMasterResponseDto>> => {
        return runPageLoad(async () => {
            return amenitiesMasterService.getAll(params);
        });
    }, [runPageLoad]);

    return (
        <>
            <AmenitiesView
                onRefresh={handleRefresh}
                onFetchData={handleFetchData}
                onCreate={handleCreate}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
                refreshTrigger={refreshTrigger}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลสิ่งอำนวยความสะดวก..." />
        </>
    );
};

export default AmenitiesMasterController;
