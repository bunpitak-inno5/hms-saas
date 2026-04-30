import React, { useCallback, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useSnackbar } from 'notistack';
import ProductsView from '../Views/ProductsView';
import { productsStore } from '@/stores';
import { productsService } from '../Services/productsService';
import type { CreateProductDto, UpdateProductDto, ProductPageOptionsDto, PageDto, ProductResponseDto } from '@hms/shared';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const ProductsController: React.FC = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleRefresh = useCallback(() => {
        setRefreshTrigger(prev => prev + 1);
    }, []);

    const handleFetchData = useCallback(async (params: Omit<ProductPageOptionsDto, 'skip'>): Promise<PageDto<ProductResponseDto>> => {
        return runPageLoad(async () => {
            return productsService.getAll(params);
        });
    }, [runPageLoad]);

    const handleCreate = useCallback(async (data: CreateProductDto) => {
        return runPageLoad(async () => {
            try {
                const newProduct = await productsService.create(data);
                productsStore.addProduct(newProduct);
                enqueueSnackbar('เพิ่มสินค้าเรียบร้อยแล้ว', { variant: 'success' });
                handleRefresh();
                return newProduct;
            } catch (error) {
                enqueueSnackbar('ไม่สามารถเพิ่มสินค้าได้', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, handleRefresh, runPageLoad]);

    const handleUpdate = useCallback(async (id: string, data: UpdateProductDto) => {
        return runPageLoad(async () => {
            try {
                const updatedProduct = await productsService.update(id, data);
                productsStore.updateProductInList(updatedProduct);
                enqueueSnackbar('อัปเดตสินค้าเรียบร้อยแล้ว', { variant: 'success' });
                handleRefresh();
                return updatedProduct;
            } catch (error) {
                enqueueSnackbar('ไม่สามารถอัปเดตสินค้าได้', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, handleRefresh, runPageLoad]);

    const handleDelete = useCallback(async (id: string) => {
        return runPageLoad(async () => {
            try {
                await productsService.delete(id);
                productsStore.removeProduct(id);
                enqueueSnackbar('ลบสินค้าเรียบร้อยแล้ว', { variant: 'success' });
                handleRefresh();
            } catch (error) {
                enqueueSnackbar('ไม่สามารถลบสินค้าได้', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, handleRefresh, runPageLoad]);

    return (
        <>
            <ProductsView
                onRefresh={handleRefresh}
                onFetchData={handleFetchData}
                onCreate={handleCreate}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
                refreshTrigger={refreshTrigger}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลสินค้า..." />
        </>
    );
});

export default ProductsController;
