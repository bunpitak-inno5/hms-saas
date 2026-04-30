import React, { useCallback, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useSnackbar } from 'notistack';
import VendorView from '../Views/VendorView';
import { vendorService, Vendor, CreateVendorDto } from '../Services/vendorService';
import DialogConfirm from '@/components/DialogConfirm';
import { PageDto, PageOptionsDto } from '@hms/shared';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const VendorController: React.FC = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const fetchVendors = useCallback(async (params: PageOptionsDto): Promise<PageDto<Vendor>> => {
        return runPageLoad(async () => {
            return vendorService.getVendors(params);
        });
    }, [runPageLoad]);

    const handleOpenDialog = (vendor?: Vendor) => {
        setSelectedVendor(vendor || null);
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setSelectedVendor(null);
    };

    const handleSubmit = useCallback(async (data: CreateVendorDto) => {
        return runPageLoad(async () => {
            try {
                if (selectedVendor) {
                    await vendorService.update(selectedVendor.id, data);
                    enqueueSnackbar('แก้ไขข้อมูลสำเร็จ', { variant: 'success' });
                } else {
                    await vendorService.create(data);
                    enqueueSnackbar('เพิ่มคู่ค้าสำเร็จ', { variant: 'success' });
                }
                setRefreshTrigger(prev => prev + 1);
                handleCloseDialog();
            } catch (error) {
                console.error('Failed to save vendor:', error);
                enqueueSnackbar('บันทึกข้อมูลไม่สำเร็จ', { variant: 'error' });
            }
        });
    }, [enqueueSnackbar, runPageLoad, selectedVendor]);

    const handleDeleteClick = (id: string) => {
        setDeleteId(id);
    };

    const handleConfirmDelete = async () => {
        if (!deleteId) return;
        await runPageLoad(async () => {
            try {
                await vendorService.delete(deleteId);
                enqueueSnackbar('ลบข้อมูลสำเร็จ', { variant: 'success' });
                setRefreshTrigger(prev => prev + 1);
            } catch (error) {
                console.error('Failed to delete vendor:', error);
                enqueueSnackbar('ลบข้อมูลไม่สำเร็จ', { variant: 'error' });
            } finally {
                setDeleteId(null);
            }
        });
    };

    return (
        <>
            <VendorView
                dialogOpen={dialogOpen}
                selectedVendor={selectedVendor}
                onOpenDialog={handleOpenDialog}
                onCloseDialog={handleCloseDialog}
                onSubmit={handleSubmit}
                onDelete={handleDeleteClick}
                refreshTrigger={refreshTrigger}
                onFetchData={fetchVendors}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลคู่ค้า..." />
            <DialogConfirm
                open={!!deleteId}
                onClose={() => setDeleteId(null)}
                onSubmit={handleConfirmDelete}
                title="ยืนยันการลบ"
                message="คุณต้องการลบข้อมูลคู่ค้านี้ใช่หรือไม่?"
                action="delete"
            />
        </>
    );
});

export default VendorController;
