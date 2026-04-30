import React, { useCallback, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useSnackbar } from 'notistack';
import InventoryView from '../Views/InventoryView';
import { productsService } from '@/features/Settings/Services/productsService';
import { inventoryService } from '../Services/inventoryService';
import { inventoryStore } from '@/stores';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';
import {
    ProductPageOptionsDto,
    StockMovementDto,
    AdjustStockDto,
    StockMovementPageOptionsDto,
    PageDto,
    ProductResponseDto
} from '@hms/shared';

const InventoryController: React.FC = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [currentTab, setCurrentTab] = useState(0);

    const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
        setCurrentTab(newValue);
    };


    const fetchStockBalance = useCallback(async (pageOptions: Omit<ProductPageOptionsDto, 'skip'>): Promise<PageDto<ProductResponseDto>> => {
        return runPageLoad(async () => {
            try {
                const response = await productsService.getAll({
                    ...pageOptions,
                    isStockItem: true
                });
                inventoryStore.setProducts(response.data, response.meta.itemCount);
                return response;
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'เกิดข้อผิดพลาดในการดึงข้อมูลสินค้า';
                enqueueSnackbar(errorMessage, { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, runPageLoad]);


    const fetchStockHistory = useCallback(async (pageOptions: Omit<StockMovementPageOptionsDto, 'skip'>): Promise<PageDto<StockMovementDto>> => {
        return runPageLoad(async () => {
            try {
                const response = await inventoryService.getAllHistory(pageOptions);
                inventoryStore.setStockMovements(response.data, response.meta.itemCount);
                return response;
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'เกิดข้อผิดพลาดในการดึงข้อมูลประวัติ';
                enqueueSnackbar(errorMessage, { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, runPageLoad]);


    const fetchProducts = useCallback(async (): Promise<ProductResponseDto[]> => {
        return runPageLoad(async () => {
            try {
                const response = await productsService.getAll({
                    take: 1000,
                    isStockItem: true,
                    isAll: false
                });
                inventoryStore.setProducts(response.data, response.meta.itemCount);
                return response.data;
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'เกิดข้อผิดพลาดในการดึงข้อมูลสินค้า';
                console.error(errorMessage);
                return [];
            }
        });
    }, [runPageLoad]);


    const handleAdjustStock = useCallback(async (data: AdjustStockDto): Promise<void> => {
        return runPageLoad(async () => {
            try {
                const newMovement: StockMovementDto = await inventoryService.adjustStock(data);
                inventoryStore.addStockMovement(newMovement);

                // Update product stock in store
                if (newMovement.product?.id && newMovement.product.stockQuantity !== undefined) {
                    inventoryStore.updateProductStock(newMovement.product.id, newMovement.product.stockQuantity);
                }

                enqueueSnackbar('ปรับปรุงสต็อกเรียบร้อยแล้ว', { variant: 'success' });
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'เกิดข้อผิดพลาดในการปรับปรุงสต็อก';
                enqueueSnackbar(errorMessage, { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, runPageLoad]);

    return (
        <>
            <InventoryView
                currentTab={currentTab}
                onTabChange={handleTabChange}
                onFetchStockBalance={fetchStockBalance}
                onFetchStockHistory={fetchStockHistory}
                onFetchProducts={fetchProducts}
                onAdjustStock={handleAdjustStock}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลสต็อก..." />
        </>
    );
});

export default InventoryController;
