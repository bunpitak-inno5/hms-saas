import { useCallback, useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useSnackbar } from 'notistack';
import { maintenanceService, MaintenanceTaskStatus, MaintenanceTaskPriority, MaintenanceTaskType } from '../Services/maintenanceService';
import MaintenanceView from '../Views/MaintenanceView';
import DialogConfirm from '../../../components/DialogConfirm';
import { maintenanceTasksStore, type MaintenanceTask, roomsStore, usersStore } from '@/stores';
import { roomsController } from '../../FrontDesk/Controllers/RoomsController';
import { RoomStatus, CleanStatus } from '@hms/shared';
import { tokenStorage } from '@/utils/tokenStorage';
import type { SelectChangeEvent } from '@mui/material';
import { usersService } from '@/features/Settings/Services/usersService';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

/**
 * Maintenance Controller
 * จัดการ Business Logic และเชื่อม Service กับ View
 */
export const MaintenanceController = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();

    // UI state (not applied until search button is clicked)
    const [statusFilter, setStatusFilter] = useState<MaintenanceTaskStatus | 'all'>('all');
    const [priorityFilter, setPriorityFilter] = useState<MaintenanceTaskPriority | 'all'>('all');

    // Date filters (UI state)
    const getDefaultStartDate = () => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    };
    const getDefaultEndDate = () => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    };

    const [startDate, setStartDate] = useState<Date | null>(getDefaultStartDate());
    const [endDate, setEndDate] = useState<Date | null>(getDefaultEndDate());

    // Active filters (used for API calls)
    const [activeFilters, setActiveFilters] = useState<{
        status: MaintenanceTaskStatus | 'all';
        priority: MaintenanceTaskPriority | 'all';
        startDate: Date;
        endDate: Date;
    }>({
        status: 'all',
        priority: 'all',
        startDate: getDefaultStartDate(),
        endDate: getDefaultEndDate(),
    });

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(9);
    const [totalTasks, setTotalTasks] = useState(0);

    // Dialog states
    const [createDialog, setCreateDialog] = useState(false);
    const [detailDialog, setDetailDialog] = useState(false);
    const [assignDialog, setAssignDialog] = useState(false); // Dialog สำหรับเลือกผู้รับผิดชอบ
    const [selectedTask, setSelectedTask] = useState<MaintenanceTask | null>(null);

    // Form state
    const [newTask, setNewTask] = useState({
        roomNumber: '',
        title: '',
        taskType: MaintenanceTaskType.REPAIR,
        description: '',
        priority: MaintenanceTaskPriority.MEDIUM,
        assignedTo: '',
        isExternalContractor: false,
        externalContractorName: '',
        estimatedCost: '0',
    });

    // Assign form state (สำหรับเลือกผู้รับผิดชอบ)
    const [assignForm, setAssignForm] = useState({
        assignedTo: '',
        isExternalContractor: false,
        externalContractorName: '',
    });

    // Confirm dialog states
    const [confirmDialog, setConfirmDialog] = useState(false);
    const [statusChangeConfirm, setStatusChangeConfirm] = useState<{
        open: boolean;
        taskId: string;
        action: 'start' | 'complete' | 'reset';
        title: string;
        message: string;
    }>({
        open: false,
        taskId: '',
        action: 'start',
        title: '',
        message: '',
    });
    const [cancelConfirm, setCancelConfirm] = useState({
        open: false,
        taskId: '',
    });

    // ==============================================
    // Data Management
    // ==============================================

    const formatDateForAPI = useCallback((date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }, []);

    const handleRefresh = useCallback(async () => {
        return runPageLoad(async () => {
            try {
                const response = await maintenanceService.getByCriteria({
                    page: currentPage,
                    limit: itemsPerPage,
                    status: activeFilters.status !== 'all' ? activeFilters.status : undefined,
                    priority: activeFilters.priority !== 'all' ? activeFilters.priority : undefined,
                    startDate: activeFilters.startDate ? formatDateForAPI(activeFilters.startDate) : undefined,
                    endDate: activeFilters.endDate ? formatDateForAPI(activeFilters.endDate) : undefined,
                });

                // If current page is out of range after filtering, snap back and refetch.
                const resolvedTotalPages = response.totalPages || 0;
                if (resolvedTotalPages > 0 && currentPage > resolvedTotalPages) {
                    setCurrentPage(resolvedTotalPages);
                    return;
                }
                if (resolvedTotalPages === 0 && currentPage !== 1) {
                    setCurrentPage(1);
                    return;
                }

                maintenanceTasksStore.tasks.clear();
                response.data.forEach(task => {
                    maintenanceTasksStore.tasks.set(task.id, task);
                });

                setTotalTasks(response.total);
            } catch {
                enqueueSnackbar('ไม่สามารถโหลดข้อมูลงานซ่อมบำรุงได้', { variant: 'error' });
            }
        });
    }, [activeFilters, currentPage, enqueueSnackbar, formatDateForAPI, itemsPerPage, runPageLoad]);

    // Load data on mount and when activeFilters/pagination change
    useEffect(() => {
        handleRefresh();
    }, [handleRefresh]);

    // ==============================================
    // Filter Handlers
    // ==============================================

    const handleSearch = () => {
        setActiveFilters({
            status: statusFilter,
            priority: priorityFilter,
            startDate: startDate || getDefaultStartDate(),
            endDate: endDate || getDefaultEndDate(),
        });
        setCurrentPage(1);
    };

    const handleStatusFilterChange = (event: SelectChangeEvent<string>) => {
        setStatusFilter(event.target.value as MaintenanceTaskStatus | 'all');
    };

    const handlePriorityFilterChange = (event: SelectChangeEvent<string>) => {
        setPriorityFilter(event.target.value as MaintenanceTaskPriority | 'all');
    };

    // Helper for toggling filters
    const handleToggleStatusFilter = (status: MaintenanceTaskStatus) => {
        const newFilter = statusFilter === status ? 'all' : status;
        setStatusFilter(newFilter);
        setActiveFilters({
            ...activeFilters,
            status: newFilter,
        });
        setCurrentPage(1);
    };

    const handleTogglePriorityFilter = (priority: MaintenanceTaskPriority) => {
        const newFilter = priorityFilter === priority ? 'all' : priority;
        setPriorityFilter(newFilter);
        setActiveFilters({
            ...activeFilters,
            priority: newFilter,
        });
        setCurrentPage(1);
    };

    const handleClearStatusFilter = () => {
        setStatusFilter('all');
    };

    const handleClearPriorityFilter = () => {
        setPriorityFilter('all');
    };

    // ==============================================
    // Pagination Handlers
    // ==============================================

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    const handleItemsPerPageChange = (newItemsPerPage: number) => {
        setItemsPerPage(newItemsPerPage);
        setCurrentPage(1); // Reset to first page
    };

    // Server-side pagination: API already returns the current page.
    const paginatedTasks = maintenanceTasksStore.filteredTasks;

    // ==============================================
    // Status Change Handlers
    // ==============================================

    const handleStartTask = (taskId: string) => {
        setStatusChangeConfirm({
            open: true,
            taskId,
            action: 'start',
            title: 'ยืนยันการเริ่มงาน',
            message: 'คุณต้องการเริ่มดำเนินการงานนี้หรือไม่?',
        });
    };

    const handleCompleteTask = (taskId: string) => {
        setStatusChangeConfirm({
            open: true,
            taskId,
            action: 'complete',
            title: 'ยืนยันการทำงานเสร็จสิ้น',
            message: 'คุณต้องการยืนยันว่างานนี้เสร็จสิ้นแล้วหรือไม่?',
        });
    };

    const handleResetToPending = (taskId: string) => {
        setStatusChangeConfirm({
            open: true,
            taskId,
            action: 'reset',
            title: 'ยืนยันการรีเซ็ตสถานะ',
            message: 'คุณต้องการเปลี่ยนสถานะงานกลับเป็น "รอเริ่มงาน" หรือไม่?',
        });
    };

    const handleCancelTask = async (taskId: string) => {
        // Show confirmation dialog
        setCancelConfirm({
            open: true,
            taskId,
        });
    };

    const confirmCancelTask = async () => {
        const taskId = cancelConfirm.taskId;

        return runPageLoad(async () => {
            // Close dialog
            setCancelConfirm({ open: false, taskId: '' });

            try {
                const task = maintenanceTasksStore.tasks.get(taskId);

                // Cancel the task via API
                const updatedTask = await maintenanceService.update(taskId, {
                    status: MaintenanceTaskStatus.CANCELLED,
                    notes: 'ยกเลิกโดยผู้ใช้'
                });
                maintenanceTasksStore.tasks.set(taskId, updatedTask);

                // Restore room to previous status (before task was created)
                if (task?.roomId && task?.previousRoomStatus) {
                    try {
                        await roomsController.updateRoomStatus(
                            task.roomId,
                            task.previousRoomStatus as RoomStatus,
                            CleanStatus.CLEAN
                        );
                    } catch (roomError) {
                        console.error('Failed to restore room status:', roomError);
                    }
                }

                enqueueSnackbar('ยกเลิกงานเรียบร้อย', { variant: 'info' });
                await handleRefresh();
            } catch (error) {
                console.error('Failed to cancel task:', error);
                enqueueSnackbar('ไม่สามารถยกเลิกงานได้', { variant: 'error' });
            }
        });
    };

    const handleConfirmStatusChange = async () => {
        const { taskId, action } = statusChangeConfirm;
        setStatusChangeConfirm({ ...statusChangeConfirm, open: false });

        return runPageLoad(async () => {
            try {
                // Get the task to find roomId
                const task = maintenanceTasksStore.tasks.get(taskId);

                switch (action) {
                    case 'start': {
                        const startedTask = await maintenanceService.update(taskId, { status: MaintenanceTaskStatus.IN_PROGRESS });
                        maintenanceTasksStore.tasks.set(taskId, startedTask);

                        // Update room status to MAINTENANCE when starting task
                        if (task?.roomId) {
                            try {
                                await roomsController.updateRoomStatus(task.roomId, RoomStatus.MAINTENANCE, '');
                            } catch (roomError) {
                                console.error('Failed to update room status:', roomError);
                            }
                        }

                        enqueueSnackbar('เริ่มดำเนินการงานเรียบร้อย', { variant: 'success' });
                        break;
                    }
                    case 'complete': {
                        const completedTask = await maintenanceService.completeTask(taskId, {});
                        maintenanceTasksStore.tasks.set(taskId, completedTask);

                        // Restore room to previous status when completing task
                        if (task?.roomId && task?.previousRoomStatus) {
                            try {
                                await roomsController.updateRoomStatus(
                                    task.roomId,
                                    task.previousRoomStatus as RoomStatus,
                                    CleanStatus.CLEAN
                                );
                            } catch (roomError) {
                                console.error('Failed to restore room status:', roomError);
                            }
                        }

                        enqueueSnackbar('ทำงานเสร็จสิ้นเรียบร้อย', { variant: 'success' });
                        break;
                    }
                    case 'reset': {
                        const resetTask = await maintenanceService.update(taskId, { status: MaintenanceTaskStatus.PENDING });
                        maintenanceTasksStore.tasks.set(taskId, resetTask);
                        enqueueSnackbar('รีเซ็ตสถานะงานเรียบร้อย', { variant: 'success' });
                        break;
                    }
                }
                await handleRefresh();
            } catch (error) {
                console.error('Failed to update task status:', error);
                enqueueSnackbar(
                    error instanceof Error ? error.message : 'ไม่สามารถอัปเดตสถานะได้',
                    { variant: 'error' }
                );
            }
        });
    };

    // ==============================================
    // Create Task Handlers
    // ==============================================

    const handleOpenCreateDialog = () => {
        // Load rooms if not loaded yet
        if (roomsStore.rooms.length === 0) {
            roomsController.fetchRooms();
        }
        // Load users if not loaded yet
        if (usersStore.users.length === 0) {
            usersService.getAll().then(response => usersStore.setUsers(response.data));
        }
        setCreateDialog(true);
    };

    const handleSubmitForm = () => {
        // Validate form
        if (!newTask.roomNumber || !newTask.title) {
            enqueueSnackbar('กรุณากรอกข้อมูลให้ครบถ้วน', { variant: 'error' });
            return;
        }

        // Open confirm dialog
        setConfirmDialog(true);
    };

    const handleConfirmCreate = async () => {
        setConfirmDialog(false);

        return runPageLoad(async () => {
            try {
                const roomId = newTask.roomNumber; // roomNumber actually contains room ID

                // Get current room status before creating task
                const room = roomsStore.rooms.find(r => r.id === roomId);
                const previousRoomStatus = room?.status || RoomStatus.AVAILABLE;

                // Create task via API
                const createdTask = await maintenanceService.create({
                    title: newTask.title,
                    description: newTask.description,
                    taskType: newTask.taskType,
                    priority: newTask.priority,
                    estimatedCost: parseFloat(newTask.estimatedCost) || 0,
                    assignedToUserId: newTask.isExternalContractor ? undefined : (newTask.assignedTo || undefined),
                    isExternalContractor: newTask.isExternalContractor,
                    externalContractorName: newTask.isExternalContractor ? newTask.externalContractorName : undefined,
                    hotelId: tokenStorage.getUser()?.hotelId || '',
                    roomId: roomId,
                    status: MaintenanceTaskStatus.PENDING,
                    previousRoomStatus: previousRoomStatus,
                });
                maintenanceTasksStore.tasks.set(createdTask.id, createdTask);

                // Update room status to MAINTENANCE
                try {
                    await roomsController.updateRoomStatus(roomId, RoomStatus.MAINTENANCE, '');
                } catch (roomError) {
                    console.error('Failed to update room status:', roomError);
                }

                // Reset form
                setNewTask({
                    roomNumber: '',
                    title: '',
                    taskType: MaintenanceTaskType.REPAIR,
                    description: '',
                    priority: MaintenanceTaskPriority.MEDIUM,
                    assignedTo: '',
                    isExternalContractor: false,
                    externalContractorName: '',
                    estimatedCost: '0',
                });
                setCreateDialog(false);

                enqueueSnackbar('สร้างงานซ่อมบำรุงสำเร็จและอัปเดตสถานะห้องเป็นซ่อมบำรุง', { variant: 'success' });

                // Refresh task list
                await handleRefresh();
            } catch (error) {
                console.error('Failed to create task:', error);
                enqueueSnackbar(
                    error instanceof Error ? error.message : 'ไม่สามารถสร้างงานได้',
                    { variant: 'error' }
                );
            }
        });
    };

    // ==============================================
    // Detail Dialog Handlers
    // ==============================================

    const handleViewDetail = (task: MaintenanceTask) => {
        setSelectedTask(task);
        setDetailDialog(true);
    };

    const handleCloseDetail = () => {
        setDetailDialog(false);
        setSelectedTask(null);
    };

    // ==============================================
    // Assign Dialog Handlers (สำหรับเลือกผู้รับผิดชอบ)
    // ==============================================

    const handleOpenAssignDialog = (task: MaintenanceTask) => {
        setSelectedTask(task);
        setAssignForm({
            assignedTo: task.assignedToUserId || '',
            isExternalContractor: task.isExternalContractor || false,
            externalContractorName: task.externalContractorName || '',
        });
        setAssignDialog(true);
    };

    const handleCloseAssignDialog = () => {
        setAssignDialog(false);
        setSelectedTask(null);
        setAssignForm({
            assignedTo: '',
            isExternalContractor: false,
            externalContractorName: '',
        });
    };

    const handleSubmitAssign = async () => {
        if (!selectedTask) return;

        // Validate: must have assignee
        if (!assignForm.isExternalContractor && !assignForm.assignedTo) {
            enqueueSnackbar('กรุณาเลือกผู้รับผิดชอบ', { variant: 'error' });
            return;
        }

        if (assignForm.isExternalContractor && !assignForm.externalContractorName) {
            enqueueSnackbar('กรุณาระบุชื่อช่างภายนอก', { variant: 'error' });
            return;
        }

        return runPageLoad(async () => {
            try {
                const updateData = {
                    assignedToUserId: assignForm.isExternalContractor ? undefined : (assignForm.assignedTo || undefined),
                    isExternalContractor: assignForm.isExternalContractor,
                    externalContractorName: assignForm.isExternalContractor ? assignForm.externalContractorName : undefined,
                };

                const updatedTask = await maintenanceService.update(selectedTask.id, updateData);
                maintenanceTasksStore.tasks.set(selectedTask.id, updatedTask);

                enqueueSnackbar('บันทึกผู้รับผิดชอบเรียบร้อย', { variant: 'success' });
                handleCloseAssignDialog();
                await handleRefresh();
            } catch (error) {
                console.error('Failed to assign user:', error);
                enqueueSnackbar('ไม่สามารถบันทึกข้อมูลได้', { variant: 'error' });
            }
        });
    };

    return (<>
        <MaintenanceView
            // Data
            filteredTasks={paginatedTasks}
            allTasksCount={totalTasks}
            statusFilter={statusFilter}
            priorityFilter={priorityFilter}
            startDate={startDate}
            endDate={endDate}
            setStartDate={setStartDate}
            setEndDate={setEndDate}
            handleSearch={handleSearch}
            stats={maintenanceTasksStore.stats}
            // Pagination
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
            // Dialog states
            createDialog={createDialog}
            detailDialog={detailDialog}
            assignDialog={assignDialog}
            confirmDialog={confirmDialog}
            statusChangeConfirm={statusChangeConfirm}
            selectedTask={selectedTask}
            // Form state
            newTask={newTask}
            setNewTask={setNewTask}
            assignForm={assignForm}
            setAssignForm={setAssignForm}
            // Stores
            roomsStore={roomsStore}
            usersStore={usersStore}
            // Filter handlers
            onStatusFilterChange={handleStatusFilterChange}
            onPriorityFilterChange={handlePriorityFilterChange}
            onToggleStatusFilter={handleToggleStatusFilter}
            onTogglePriorityFilter={handleTogglePriorityFilter}
            onClearStatusFilter={handleClearStatusFilter}
            onClearPriorityFilter={handleClearPriorityFilter}
            // Status change handlers
            onStartTask={handleStartTask}
            onCompleteTask={handleCompleteTask}
            onResetToPending={handleResetToPending}
            onCancelTask={handleCancelTask}
            onConfirmStatusChange={handleConfirmStatusChange}
            // Create task handlers
            onOpenCreateDialog={handleOpenCreateDialog}
            onCloseCreateDialog={() => setCreateDialog(false)}
            onSubmitForm={handleSubmitForm}
            onConfirmCreate={handleConfirmCreate}
            onCancelCreate={() => setConfirmDialog(false)}
            // Detail dialog handlers
            onViewDetail={handleViewDetail}
            onCloseDetail={handleCloseDetail}
            // Assign dialog handlers
            onOpenAssignDialog={handleOpenAssignDialog}
            onCloseAssignDialog={handleCloseAssignDialog}
            onSubmitAssign={handleSubmitAssign}
            // Status change confirm handlers
            onCloseStatusChangeConfirm={() => setStatusChangeConfirm({ ...statusChangeConfirm, open: false })}
            // Pagination handlers
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
        />
        <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลงานซ่อมบำรุง..." />
        <DialogConfirm
            open={cancelConfirm.open}
            action="delete"
            title="ยืนยันการยกเลิกงาน"
            message="คุณต้องการยกเลิกงานนี้ใช่หรือไม่? ห้องจะกลับไปสถานะเดิมก่อนสร้างงาน"
            onClose={() => setCancelConfirm({ open: false, taskId: '' })}
            onSubmit={confirmCancelTask}
        />
    </>);
});

export default MaintenanceController;
