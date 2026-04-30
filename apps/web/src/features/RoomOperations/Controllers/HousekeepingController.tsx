import React, { useCallback, useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { CleanStatus, RoomStatus } from '@hms/shared';
import HousekeepingView from '../Views/HousekeepingView';
import DialogConfirm from '../../../components/DialogConfirm';
import { housekeepingService } from '../Services/housekeepingService';
import { housekeepingStore, usersStore, roomsStore, type HousekeepingTask, TaskStatus, HousekeepingTaskType } from '../../../stores';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { roomsController } from '../../FrontDesk/Controllers/RoomsController';
import { useSnackbar } from 'notistack';
import { usersService } from '../../Settings/Services/usersService';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

export const HousekeepingController: React.FC = observer(() => {
  const { enqueueSnackbar } = useSnackbar();
  const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
  const [assigneeFilter, setAssigneeFilter] = useState<string | null>(null);
  const [paginationInitialized, setPaginationInitialized] = useState(false);

  // UI state (not applied until search button is clicked)
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [taskTypeFilter, setTaskTypeFilter] = useState<HousekeepingTaskType | 'all'>('all');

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
    status: TaskStatus | 'all';
    taskType: HousekeepingTaskType | 'all';
    assignee: string | null;
    startDate: Date;
    endDate: Date;
  }>({
    status: 'all',
    taskType: 'all',
    assignee: null,
    startDate: getDefaultStartDate(),
    endDate: getDefaultEndDate(),
  });

  const [createDialog, setCreateDialog] = useState(false);
  const [viewEditDialog, setViewEditDialog] = useState(false);
  const [assignDialog, setAssignDialog] = useState(false);
  const [createConfirmDialog, setCreateConfirmDialog] = useState(false);
  const [updateConfirmDialog, setUpdateConfirmDialog] = useState(false);
  const [statusChangeConfirm, setStatusChangeConfirm] = useState({
    open: false,
    taskId: '',
    task: null as HousekeepingTask | null,
    action: '' as 'start' | 'complete' | 'reset',
    title: '',
    message: '',
  });
  const [cancelConfirm, setCancelConfirm] = useState({
    open: false,
    taskId: '',
  });
  const [selectedTask, setSelectedTask] = useState<HousekeepingTask | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editTaskData, setEditTaskData] = useState<Partial<HousekeepingTask>>({});

  const [newTask, setNewTask] = useState({
    roomId: '',
    task: 'cleaning' as HousekeepingTask['task'],
    assignedToUserId: '',
    notes: '',
  });

  const [assignForm, setAssignForm] = useState({
    assignedToUserId: '',
  });

  // Get users with housekeeper role
  const users = usersStore.getUsersByRoleCode('housekeeper');

  // Get available rooms (not in cleaning and without active housekeeping tasks)
  const rooms = Array.from(roomsStore.rooms.values()).filter(room => {
    return room.status !== RoomStatus.MAINTENANCE && room.cleanStatus !== CleanStatus.CLEANING;
  });

  const statistics = housekeepingStore.stats;

  const [searchParams] = useSearchParams();
  const roomId = searchParams.get('roomId');
  const navigate = useNavigate();

  // Read pagination values into local variables so React hooks deps stay valid.
  // (MobX observer will still re-render when these change.)
  const currentPage = housekeepingStore.currentPage;
  const pageSize = housekeepingStore.pageSize;

  const formatDateForAPI = useCallback((date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const fetchData = useCallback(async () => {
    return runPageLoad(async () => {
      await housekeepingService.getByCriteria({
        page: currentPage,
        limit: pageSize,
        status: activeFilters.status !== 'all' ? (activeFilters.status as TaskStatus) : undefined,
        type: activeFilters.taskType !== 'all' ? (activeFilters.taskType as HousekeepingTaskType) : undefined,
        assignedToUserId: activeFilters.assignee || undefined,
        startDate: activeFilters.startDate ? formatDateForAPI(activeFilters.startDate) : undefined,
        endDate: activeFilters.endDate ? formatDateForAPI(activeFilters.endDate) : undefined,
      });
    });
  }, [activeFilters, formatDateForAPI, runPageLoad, currentPage, pageSize]);

  const fetchUsers = useCallback(async () => {
    if (usersStore.users.length === 0) {
      return runPageLoad(async () => {
        try {
          const response = await usersService.getAll({ take: 1000, isAll: true });
          usersStore.setUsers(response.data);
        } catch (error) {
          console.error('Failed to fetch users', error);
        }
      });
    }
  }, [runPageLoad]);

  // Reset pagination when entering this screen so we don't land on an out-of-range page
  // (e.g., previously on page 3 but today has only 1 page).
  useEffect(() => {
    housekeepingStore.setCurrentPage(1);
    setPaginationInitialized(true);
    if (roomsStore.rooms.length === 0) {
      void runPageLoad(async () => {
        try {
          await roomsController.fetchRooms();
        } catch {
          enqueueSnackbar('ไม่สามารถโหลดข้อมูลห้องพักได้', { variant: 'error' });
        }
      });
    }
  }, [enqueueSnackbar, runPageLoad]);

  // Fetch list data whenever filters/page/pageSize change (after initialization)
  useEffect(() => {
    if (!paginationInitialized) return;
    fetchData();
  }, [fetchData, paginationInitialized]);

  // Fetch users once (or when store is empty)
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Open create dialog only when navigated with roomId param
  useEffect(() => {
    if (roomId && roomId !== '') {
      setNewTask(prev => ({
        ...prev,
        roomId
      }));
      setCreateDialog(true);
    }
  }, [roomId]);

  const filteredTasks = housekeepingStore.filteredTasks;
  const totalTasks = housekeepingStore.totalTasks;
  const paginatedTasks = filteredTasks;

  // fetchData/fetchUsers defined above (memoized)

  const handleSearch = () => {
    setActiveFilters({
      status: statusFilter,
      taskType: taskTypeFilter,
      assignee: assigneeFilter,
      startDate: startDate || getDefaultStartDate(),
      endDate: endDate || getDefaultEndDate(),
    });
    housekeepingStore.setCurrentPage(1);
  };

  const getTaskLabel = (task: HousekeepingTask['task']) => {
    switch (task) {
      case 'cleaning': return 'ทำความสะอาดปกติ';
      case 'maintenance': return 'ซ่อมแซม';
      case 'inspection': return 'ตรวจสอบ';
      case 'deep_clean': return 'ทำความสะอาดลึก';
      case 'cancelled': return 'ยกเลิก';
      default: return task;
    }
  };

  const getAvailableRooms = () => {
    return rooms.filter(room => {
      const hasActiveTask = housekeepingStore.getActiveTaskByRoomId(room.id);
      return room.cleanStatus !== CleanStatus.CLEANING && !hasActiveTask;
    });
  };

  const getStatusLabel = (status: HousekeepingTask['status']) => {
    switch (status) {
      case 'pending': return 'รอดำเนินการ';
      case 'in_progress': return 'กำลังทำ';
      case 'completed': return 'เสร็จสิ้น';
      case 'cancelled': return 'ยกเลิก';
      default: return status;
    }
  };

  const getStatusColor = (status: HousekeepingTask['status']): string => {
    const colorMap: Record<string, string> = {
      'pending': '#f59e0b', // amber
      'in_progress': '#8b5cf6', // purple
      'completed': '#10b981', // green
      'cancelled': '#ef4444', // red
    };
    return colorMap[status] || '#6b7280';
  };

  const getStatusChipColor = (status: HousekeepingTask['status']): string => {
    const colorMap: Record<string, string> = {
      'pending': '#fef3c7', // amber light
      'in_progress': '#ede9fe', // purple light
      'completed': '#d1fae5', // green light
      'cancelled': '#fee2e2', // red light
    };
    return colorMap[status] || '#f3f4f6';
  };

  const getRoomNumber = (roomId: string): string => {
    const room = Array.from(roomsStore.rooms.values()).find(r => r.id === roomId);
    return room?.number || '-';
  };

  const handleStartTask = (taskId: string, task: HousekeepingTask) => {
    setStatusChangeConfirm({
      open: true,
      taskId,
      task,
      action: 'start',
      title: 'ยืนยันการเริ่มงาน',
      message: `คุณต้องการเริ่มทำงาน "${getTaskLabel(task.task)}" สำหรับห้อง ${getRoomNumber(task.roomId)} ใช่หรือไม่?`,
    });
  };

  const handleCompleteTask = (taskId: string, task: HousekeepingTask) => {
    setStatusChangeConfirm({
      open: true,
      taskId,
      task,
      action: 'complete',
      title: 'ยืนยันการเสร็จสิ้นงาน',
      message: `คุณต้องการทำเครื่องหมายงานนี้ว่าเสร็จสิ้นใช่หรือไม่?`,
    });
  };

  const handleResetTask = (taskId: string, task: HousekeepingTask) => {
    setStatusChangeConfirm({
      open: true,
      taskId,
      task,
      action: 'reset',
      title: 'ยืนยันการย้อนกลับสถานะ',
      message: `คุณต้องการย้อนสถานะงานกลับเป็น "รอดำเนินการ" ใช่หรือไม่?`,
    });
  };

  const handleConfirmStatusChange = async () => {
    const { taskId, task, action } = statusChangeConfirm;
    if (!task) return;

    return runPageLoad(async () => {
      if (action === 'start') {
        await housekeepingService.updateStatus(taskId, TaskStatus.IN_PROGRESS);
      } else if (action === 'complete') {
        await housekeepingService.updateStatus(taskId, TaskStatus.COMPLETED, new Date());

        // Update room clean status to CLEAN
        // Note: We use updateCleanStatus instead of updateRoomStatus to avoid reverting
        // the room availability status (e.g. if the room was transferred, it should stay AVAILABLE)
        if (task.roomId) {
          try {
            await roomsController.updateCleanStatus(
              task.roomId,
              CleanStatus.CLEAN
            );
          } catch (roomError) {
            console.error('Failed to update room clean status:', roomError);
          }
        }
      } else if (action === 'reset') {
        await housekeepingService.updateStatus(taskId, TaskStatus.PENDING);
      }

      setStatusChangeConfirm({
        open: false,
        taskId: '',
        task: null,
        action: '' as 'start' | 'complete' | 'reset',
        title: '',
        message: '',
      });
    });
  };

  const handleCloseStatusChangeConfirm = () => {
    setStatusChangeConfirm({
      open: false,
      taskId: '',
      task: null,
      action: '' as 'start' | 'complete' | 'reset',
      title: '',
      message: '',
    });
  };

  const handleCreateTask = async () => {
    setCreateConfirmDialog(true);
  };

  const handleConfirmCreateTask = async () => {
    if (!newTask.roomId) return;

    return runPageLoad(async () => {
      try {
        const room = Array.from(roomsStore.rooms.values()).find(r => r.id === newTask.roomId);
        await housekeepingService.create({
          roomId: newTask.roomId,
          task: newTask.task,
          assignedToUserId: newTask?.assignedToUserId !== '' && newTask?.assignedToUserId ? newTask.assignedToUserId : null,
          scheduledAt: new Date(),
          status: TaskStatus.PENDING,
          notes: newTask.notes,
          previousRoomStatus: room?.status || 'available',
          source: 'manual',
        });

        // Update room clean status to DIRTY (pending/being cleaned)
        try {
          const room = roomsStore.rooms.find(r => r.id === newTask.roomId);
          if (room) {
            await roomsController.updateRoomStatus(
              newTask.roomId,
              room.status,
              CleanStatus.DIRTY
            );
          }
        } catch (roomError) {
          console.error('Failed to update room clean status:', roomError);
        }

        setNewTask({
          roomId: '',
          task: 'cleaning',
          assignedToUserId: '',
          notes: '',
        });
        setCreateDialog(false);
        setCreateConfirmDialog(false);
        if (roomId && roomId !== '') {
          navigate('/front-desk/rooms');
        }
      } catch (error) {
        console.error('Failed to create housekeeping task:', error);
        enqueueSnackbar('ไม่สามารถสร้างงานได้', { variant: 'error' });
      }
    });
  };

  const handleCancelCreateTask = () => {
    setNewTask({
      roomId: '',
      task: 'cleaning',
      assignedToUserId: '',
      notes: '',
    });
    setCreateConfirmDialog(false);
    setCreateDialog(false);
  };

  const handleViewTask = (task: HousekeepingTask) => {
    setSelectedTask(task);
    setEditTaskData(task);
    setEditMode(false);
    setViewEditDialog(true);
  };

  const handleSaveTask = async () => {
    setUpdateConfirmDialog(true);
  };

  const handleConfirmUpdateTask = async () => {
    if (!selectedTask) return;

    return runPageLoad(async () => {
      try {
        await housekeepingService.update(selectedTask.id, editTaskData);
        setEditMode(false);
        setEditTaskData({});
        setUpdateConfirmDialog(false);
        setCreateConfirmDialog(false);
        setViewEditDialog(false);

        const updatedTask = housekeepingStore.getTaskById(selectedTask.id);
        if (updatedTask) {
          setSelectedTask(updatedTask);
        }
      } catch (error) {
        console.error('Failed to save task:', error);
      }
    });

  };

  const handleCancelUpdateTask = () => {
    setUpdateConfirmDialog(false);
  };

  const handleCloseViewEditDialog = () => {
    setViewEditDialog(false);
    setSelectedTask(null);
    setEditMode(false);
    setEditTaskData({});
  };

  // Assign dialog handlers
  const handleOpenAssignDialog = (task: HousekeepingTask) => {
    setSelectedTask(task);
    setAssignForm({
      assignedToUserId: task.assignedToUserId || '',
    });
    setAssignDialog(true);
  };

  const handleCloseAssignDialog = () => {
    setAssignDialog(false);
    setSelectedTask(null);
    setAssignForm({ assignedToUserId: '' });
  };

  const handleSubmitAssign = async () => {
    if (!selectedTask) return;

    if (!assignForm.assignedToUserId) {
      enqueueSnackbar('กรุณาเลือกแม่บ้าน', { variant: 'warning' });
      return;
    }

    return runPageLoad(async () => {
      try {
        await housekeepingService.update(selectedTask.id, {
          assignedToUserId: assignForm.assignedToUserId,
        });

        handleCloseAssignDialog();
        await fetchData();
      } catch (error) {
        console.error('Failed to assign housekeeper:', error);
        enqueueSnackbar('ไม่สามารถบันทึกข้อมูลได้', { variant: 'error' });
      }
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
      await roomsController.fetchRooms();
      try {
        const task = housekeepingStore.getTaskById(taskId);

        // Cancel the task
        await housekeepingService.cancelTask(taskId, 'ยกเลิกโดยผู้ใช้');

        // Restore room status based on task source
        if (task?.roomId) {
          try {
            const room = roomsStore.rooms.find(r => r.id === task.roomId);

            if (room) {
              // Simplified logic: If room is Available or Occupied, keep that status and set to Clean.
              // This prevents reverting to 'Occupied' if the room was transferred (became Available)
              // but the task has previousRoomStatus='Occupied'.
              if (room.status === RoomStatus.AVAILABLE || room.status === RoomStatus.OCCUPIED) {
                await roomsController.updateRoomStatus(
                  task.roomId,
                  room.status,
                  CleanStatus.CLEAN
                );
              } else {
                if (task.source && task.previousRoomStatus) {
                  if (task.source === 'manual') {
                    // For manually created tasks, restore to previous room status
                    const previousStatus = task.previousRoomStatus as RoomStatus;
                    await roomsController.updateRoomStatus(
                      task.roomId,
                      previousStatus,
                      CleanStatus.CLEAN
                    );
                  } else {
                    // For tasks from checkout/transfer, just set clean status
                    await roomsController.updateRoomStatus(
                      task.roomId,
                      room.status,
                      CleanStatus.CLEAN
                    );
                  }
                } else {
                  // Legacy tasks without source field - use old flow (just set CLEAN)
                  await roomsController.updateRoomStatus(
                    task.roomId,
                    room.status,
                    CleanStatus.CLEAN
                  );
                }
              }
              // If task has source and previousRoomStatus (new tasks)
            }
          } catch (roomError) {
            console.error('Failed to restore room status:', roomError);
          }
        }

        enqueueSnackbar('ยกเลิกงานเรียบร้อย', { variant: 'info' });
        await fetchData();
      } catch (error) {
        console.error('Failed to cancel task:', error);
        enqueueSnackbar('ไม่สามารถยกเลิกงานได้', { variant: 'error' });
      }
    });
  };

  // Pagination handlers
  const handlePageChange = (page: number) => {
    housekeepingStore.setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    housekeepingStore.setPageSize(newItemsPerPage);
    housekeepingStore.setCurrentPage(1);
  };

  const handleTaskTypeFilterChange = (filter: HousekeepingTask['task'] | 'all') => {
    setTaskTypeFilter(filter as HousekeepingTaskType | 'all');
  };

  const handleStatusFilterChange = (filter: HousekeepingTask['status'] | 'all') => {
    setStatusFilter(filter as TaskStatus | 'all');
  };

  const viewProps = {
    // Data
    tasks: paginatedTasks,
    allTasksCount: totalTasks,
    rooms: getAvailableRooms(),
    users,
    statistics,

    // State
    statusFilter,
    taskTypeFilter,
    assigneeFilter,
    startDate,
    endDate,
    createDialog,
    viewEditDialog,
    assignDialog,
    assignForm,
    selectedTask,
    editMode,
    editTaskData,
    createConfirmDialog,
    updateConfirmDialog,
    statusChangeConfirm,
    newTask,

    // Pagination
    currentPage: housekeepingStore.currentPage,
    itemsPerPage: housekeepingStore.pageSize,

    // Actions
    setStatusFilter: handleStatusFilterChange,
    setTaskTypeFilter: handleTaskTypeFilterChange,
    setAssigneeFilter,
    setStartDate,
    setEndDate,
    handleSearch,
    setCreateDialog,
    setCreateConfirmDialog,
    setUpdateConfirmDialog,
    setNewTask,
    setEditMode,
    setEditTaskData,
    setAssignForm,
    handleStartTask,
    handleCompleteTask,
    handleResetTask,
    handleConfirmStatusChange,
    handleCloseStatusChangeConfirm,
    handleCreateTask,
    handleConfirmCreateTask,
    handleConfirmUpdateTask,
    handleViewTask,
    handleSaveTask,
    handleCloseViewEditDialog,
    handleOpenAssignDialog,
    handleCloseAssignDialog,
    handleSubmitAssign,
    handleCancelTask,
    // handleStatusFilterClick,
    handlePageChange,
    handleItemsPerPageChange,
    handleCancelCreateTask,
    // Helper functions
    getTaskLabel,
    getStatusLabel,
    getStatusColor,
    getStatusChipColor,
    getRoomNumber,
  };

  return (
    <>
      <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลงานแม่บ้าน..." />
      <HousekeepingView {...viewProps} />
      <DialogConfirm
        open={createConfirmDialog}
        action="create"
        title="ยืนยันการสร้างงาน"
        message="คุณต้องการสร้างงานใหม่ใช่หรือไม่?"
        onClose={handleCancelCreateTask}
        onSubmit={handleConfirmCreateTask}
      />
      <DialogConfirm
        open={updateConfirmDialog}
        action="edit"
        title="ยืนยันการบันทึกการเปลี่ยนแปลง"
        message="คุณต้องการบันทึกการเปลี่ยนแปลงใช่หรือไม่?"
        onClose={handleCancelUpdateTask}
        onSubmit={handleConfirmUpdateTask}
      />
      <DialogConfirm
        open={statusChangeConfirm.open}
        action="edit"
        title={statusChangeConfirm.title}
        message={statusChangeConfirm.message}
        onClose={handleCloseStatusChangeConfirm}
        onSubmit={handleConfirmStatusChange}
      />
      <DialogConfirm
        open={cancelConfirm.open}
        action="delete"
        title="ยืนยันการยกเลิกงาน"
        message="คุณต้องการยกเลิกงานนี้ใช่หรือไม่? ห้องจะกลับไปสถานะเดิมก่อนสร้างงาน"
        onClose={() => setCancelConfirm({ open: false, taskId: '' })}
        onSubmit={confirmCancelTask}
      />
    </>
  );
});

export default HousekeepingController;