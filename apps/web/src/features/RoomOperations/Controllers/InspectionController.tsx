import { observer } from 'mobx-react-lite';
import { useCallback, useEffect } from 'react';
import { useSnackbar } from 'notistack';
import { inspectionService } from '../Services/inspectionService';
import { productsService } from '@/features/Settings/Services/productsService';
import { hotelsStore, productsStore, inspectionStore } from '@/stores';
import InspectionView from '../Views/InspectionView';
import { InspectionDialog } from '@/components/RoomOperations/Inspection/InspectionDialog';
import type { DamageItem, MinibarItem } from '@/stores/inspectionStore';
import { tokenStorage } from '@/utils/tokenStorage';
import { loadCheckoutSessions } from '@/utils/checkoutHelpers';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

export const InspectionController = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();

    // Load data when component mounts
    const loadData = useCallback(async () => {
        return runPageLoad(async () => {
            try {
                const hotelId = hotelsStore.currentHotel?.id;
                await loadCheckoutSessions();
                if (hotelId) {
                    const response = await productsService.getAllProducts({ hotelId, take: 1000, isAll: true });
                    productsStore.setProducts(response.data);
                }
            } catch (error) {
                console.error('❌ [InspectionController] Failed to load inspection tasks:', error);
            }
        });
    }, [runPageLoad]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // Get data from store
    const tasks = inspectionStore.tasksArray;
    const showDialog = inspectionStore.showInspectionDialog;
    const inspectionTask = inspectionStore.inspectionTask;

    // ============================================
    // Handlers
    // ============================================

    const handleRefresh = useCallback(async () => {
        return runPageLoad(async () => {
            try {
                // Close dialog first if it's open to prevent using stale task reference
                if (showDialog) {
                    inspectionStore.closeInspectionDialog();
                }

                // Reload checkout sessions to refresh inspection tasks
                await loadCheckoutSessions();

                enqueueSnackbar('รีเฟรชข้อมูลแล้ว', { variant: 'success' });
            } catch (error) {
                console.error('❌ [InspectionController] Failed to refresh:', error);
                enqueueSnackbar('เกิดข้อผิดพลาดในการรีเฟรช', { variant: 'error' });
            }
        });
    }, [enqueueSnackbar, runPageLoad, showDialog]);

    const handleInspect = useCallback((taskId: string) => {
        inspectionStore.openInspectionDialog(taskId);
    }, []);

    const handleCloseDialog = useCallback(() => {
        inspectionStore.closeInspectionDialog();
    }, []);

    const handleCompleteInspection = useCallback(
        async (
            taskId: string,
            damageItems: DamageItem[],
            minibarItems: MinibarItem[],
            notes: string
        ) => {
            return runPageLoad(async () => {
                try {
                    const task = inspectionStore.tasks.get(taskId);
                    if (!task) {
                        throw new Error('Task not found');
                    }

                    const inspectionId = task.inspectionId;
                    if (!inspectionId) {
                        throw new Error('No inspection ID found');
                    }

                    // Get current user
                    const currentUser = tokenStorage.getUser();
                    const userId = currentUser?.id;
                    if (!userId) {
                        throw new Error('User not authenticated');
                    }

                    // Call service to complete inspection
                    await inspectionService.completeInspection(inspectionId, {
                        inspectedByUserId: userId,
                        status: damageItems.length > 0 ? 'failed' : 'passed',
                        damageItems: damageItems.map(item => ({
                            itemId: item.damageItemMasterId || item.id,
                            itemName: item.name,
                            description: item.description,
                            quantity: item.quantity,
                            repairCost: item.repairCost,
                            photos: item.photos || []
                        })),
                        minibarItems: minibarItems.map(item => ({
                            productId: item.productId || '',
                            productName: item.productName,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice,
                            total: item.total
                        })),
                        notes
                    });

                    // Update store
                    inspectionStore.completeInspection(taskId, damageItems, minibarItems, notes);

                    // Reload checkout sessions to reflect changes
                    await loadCheckoutSessions();

                    enqueueSnackbar('บันทึกผลการตรวจห้องเรียบร้อย', { variant: 'success' });

                    // Remove completed task after a delay
                    setTimeout(() => {
                        inspectionStore.removeTask(taskId);
                    }, 1000);
                } catch (error) {
                    console.error('Failed to complete inspection:', error);
                    enqueueSnackbar('เกิดข้อผิดพลาดในการบันทึกผล', { variant: 'error' });
                }
            });
        },
        [enqueueSnackbar, runPageLoad]
    );

    const handleRemoveTask = useCallback((taskId: string) => {
        if (window.confirm('ต้องการลบรายการนี้?')) {
            inspectionStore.removeTask(taskId);
            enqueueSnackbar('ลบรายการแล้ว', { variant: 'info' });
        }
    }, [enqueueSnackbar]);

    return (
        <>
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลตรวจห้อง..." />
            <InspectionView
                tasks={tasks}
                onRefresh={handleRefresh}
                onInspect={handleInspect}
                onRemoveTask={handleRemoveTask}
            />

            <InspectionDialog
                open={showDialog}
                task={inspectionTask}
                onClose={handleCloseDialog}
                onComplete={handleCompleteInspection}
            />
        </>
    );
});
