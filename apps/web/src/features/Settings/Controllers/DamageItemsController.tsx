import React, { useCallback, useState } from 'react';
import DamageItemsView from '../Views/DamageItemsView';
import { damageItemsService } from '../Services/damageItemsService';
import type {
    CreateDamageItemMasterDto,
    UpdateDamageItemMasterDto,
    DamageItemMasterPageOptionsDto,
    DamageItemMasterResponseDto,
    ProductResponseDto,
    PageDto,
} from '@hms/shared';
import { useSnackbar } from 'notistack';
import { productsService } from '../Services/productsService';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const DamageItemsController: React.FC = () => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleRefresh = useCallback(() => {
        setRefreshTrigger(prev => prev + 1);
    }, []);

    const handleFetchData = useCallback(async (params: Omit<DamageItemMasterPageOptionsDto, 'skip'>): Promise<PageDto<DamageItemMasterResponseDto>> => {
        return runPageLoad(async () => {
            return damageItemsService.getAll(params);
        });
    }, [runPageLoad]);

    const handleFetchProducts = useCallback(async (): Promise<ProductResponseDto[]> => {
        return runPageLoad(async () => {
            const response = await productsService.getAll({ type: 'Equipment', take: 1000, isAll: true });
            return response.data;
        });
    }, [runPageLoad]);

    const handleCreate = useCallback(async (data: CreateDamageItemMasterDto) => {
        return runPageLoad(async () => {
            try {
                const newItem = await damageItemsService.create(data);
                enqueueSnackbar('สร้างรายการความเสียหายสำเร็จ', { variant: 'success' });
                return newItem;
            } catch (error) {
                enqueueSnackbar('สร้างรายการความเสียหายไม่สำเร็จ', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, runPageLoad]);

    const handleUpdate = useCallback(async (id: string, data: UpdateDamageItemMasterDto) => {
        return runPageLoad(async () => {
            try {
                const updatedItem = await damageItemsService.update(id, data);
                enqueueSnackbar('อัปเดตรายการความเสียหายสำเร็จ', { variant: 'success' });
                return updatedItem;
            } catch (error) {
                enqueueSnackbar('อัปเดตรายการความเสียหายไม่สำเร็จ', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, runPageLoad]);

    const handleDelete = useCallback(async (id: string) => {
        return runPageLoad(async () => {
            try {
                await damageItemsService.delete(id);
                enqueueSnackbar('ลบรายการความเสียหายสำเร็จ', { variant: 'success' });
            } catch (error) {
                enqueueSnackbar('ลบรายการความเสียหายไม่สำเร็จ', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, runPageLoad]);

    return (
        <>
            <DamageItemsView
                onRefresh={handleRefresh}
                onFetchData={handleFetchData}
                onFetchProducts={handleFetchProducts}
                onCreate={handleCreate}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
                refreshTrigger={refreshTrigger}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลรายการความเสียหาย..." />
        </>
    );
};

export default DamageItemsController;
