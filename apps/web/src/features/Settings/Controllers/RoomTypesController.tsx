import React, { useCallback, useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { roomTypesStore, amenitiesMasterStore } from '@/stores';
import { roomTypesService } from '@/features/Settings/Services/roomTypesService';
import { amenitiesMasterService } from '@/features/Settings/Services/amenitiesMasterService';
import { useSnackbar } from 'notistack';
import type { RoomTypeResponseDto, RoomTypePageOptionsDto } from '@hms/shared';
import RoomTypesView from '../Views/RoomTypesView';
import { tokenStorage } from '@/utils/tokenStorage';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';
import { useNavigate } from 'react-router-dom';

const RoomTypesController: React.FC = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const navigate = useNavigate();
    const hotelId = tokenStorage.getUser()?.hotelId;
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleRefresh = useCallback(async () => {
        setRefreshTrigger(prev => prev + 1);
        return runPageLoad(async () => {
            try {
                // ดึง amenities master data
                if (hotelId) {
                    const response = await amenitiesMasterService.getAll({ hotelId, isAll: true });
                    amenitiesMasterStore.setAmenities(response.data);
                }
            } catch {
                enqueueSnackbar('ไม่สามารถโหลดข้อมูลได้', { variant: 'error' });
            }
        });
    }, [enqueueSnackbar, hotelId, runPageLoad]);

    useEffect(() => {
        handleRefresh();
    }, [handleRefresh]);

    const handleAdd = () => {
        navigate('/settings/room-types/create');
    };

    const handleEdit = (roomType: RoomTypeResponseDto) => {
        navigate(`/settings/room-types/${roomType.id}/edit`);
    };

    const handleDelete = useCallback(async (id: string): Promise<void> => {
        return runPageLoad(async () => {
            try {
                await roomTypesService.delete(id);
                roomTypesStore.removeRoomType(id);
                enqueueSnackbar('ลบประเภทห้องพักสำเร็จ', { variant: 'success' });
                setRefreshTrigger(prev => prev + 1); // Refresh table
            } catch (error) {
                enqueueSnackbar('ไม่สามารถลบประเภทห้องพักได้', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, runPageLoad]);

    const handleFetchData = useCallback(async (params: Omit<RoomTypePageOptionsDto, 'skip'>) => {
        return runPageLoad(async () => {
            return roomTypesService.getAll(params);
        });
    }, [runPageLoad]);

    return (
        <>
            <RoomTypesView
                onRefresh={handleRefresh}
                onFetchData={handleFetchData}
                onAdd={handleAdd}
                onEdit={handleEdit}
                onDelete={handleDelete}
                refreshTrigger={refreshTrigger}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลประเภทห้องพัก..." />
        </>
    );
});

export default RoomTypesController;
