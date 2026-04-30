import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { observer } from 'mobx-react-lite';
import { CreateTransactionDto } from '@hms/shared';
import { transactionService } from '../Services/transactionService';
import { vendorService } from '@/features/Settings/Services/vendorService';
import { productsService } from '@/features/Settings/Services/productsService';
import { vendorStore, productsStore } from '@/stores';
import TransactionCreateView from '../Views/TransactionCreateView';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const TransactionCreateController: React.FC = observer(() => {
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading, run } = useLoadingCounter();

    useEffect(() => {
        void run(async () => {
            await Promise.all([
                fetchVendors(),
                fetchProducts()
            ]);
        });
    }, [run]);

    const fetchVendors = async () => {
        try {
            const data = await vendorService.getAll();
            vendorStore.setVendors(data);
        } catch (error) {
            console.error('Failed to fetch vendors:', error);
        }
    };

    const fetchProducts = async () => {
        try {
            const response = await productsService.getAll({ take: 1000, isAll: true });
            // Filter only stock products (isStockItem = true)
            const stockProducts = response.data.filter(product => product.isStockItem === true);
            productsStore.setProducts(stockProducts);
        } catch (error) {
            console.error('Failed to fetch products:', error);
        }
    };

    const handleSubmit = async (data: CreateTransactionDto) => {
        await run(async () => {
            try {
                await transactionService.create(data);
                enqueueSnackbar('บันทึกรายการสำเร็จ', { variant: 'success' });
                navigate('/transactions');
            } catch (error) {
                console.error('Failed to create transaction:', error);
                enqueueSnackbar('เกิดข้อผิดพลาดในการบันทึกรายการ', { variant: 'error' });
            }
        });
    };

    const handleCancel = () => {
        navigate(-1);
    };

    return (
        <>
            <LoadingBackdrop open={isLoading} message="กำลังโหลดข้อมูลรายการ..." />
            <TransactionCreateView
                vendors={vendorStore.vendors}
                products={productsStore.products}
                onSubmit={handleSubmit}
                onCancel={handleCancel}
            />
        </>
    );
});

export default TransactionCreateController;
