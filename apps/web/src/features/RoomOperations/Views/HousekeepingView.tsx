import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  // alpha,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Autocomplete,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { th } from 'date-fns/locale';
import Grid from '@mui/material/Grid2';
import {
  // CleaningServices,
  PlayArrow,
  CheckCircle,
  Add,
  Person,
  // Schedule,
  Hotel,
  ErrorOutline
} from '@mui/icons-material';
import type { HousekeepingTask, HousekeepingStatistics } from '@/stores/housekeepingStore';
// import { TaskStatus } from '@/stores';
import type { UserResponseDto } from '@hms/shared';
import type { RoomWithDetails } from '../../../stores';
import Pagination from '../../../components/common/Pagination';
import { pageSubtitleSx } from '@/constants/pageTypography';

interface HousekeepingViewProps {
  // Data
  tasks: HousekeepingTask[];
  allTasksCount: number;
  rooms: RoomWithDetails[];
  users: UserResponseDto[];
  statistics: HousekeepingStatistics;

  // State
  statusFilter: HousekeepingTask['status'] | 'all';
  taskTypeFilter: HousekeepingTask['task'] | 'all';
  assigneeFilter: string | null;
  startDate: Date | null;
  endDate: Date | null;
  setStartDate: (date: Date | null) => void;
  setEndDate: (date: Date | null) => void;
  handleSearch: () => void;
  createDialog: boolean;
  viewEditDialog: boolean;
  assignDialog: boolean;
  assignForm: {
    assignedToUserId: string;
  };
  selectedTask: HousekeepingTask | null;
  editMode: boolean;
  editTaskData: Partial<HousekeepingTask>;
  statusChangeConfirm: {
    open: boolean;
    taskId: string;
    task: HousekeepingTask | null;
    action: 'start' | 'complete' | 'reset';
    title: string;
    message: string;
  };
  newTask: {
    roomId: string;
    task: HousekeepingTask['task'];
    assignedToUserId: string;
    notes: string;
  };

  // Pagination
  currentPage: number;
  itemsPerPage: number;

  // Actions
  setStatusFilter: (filter: HousekeepingTask['status'] | 'all') => void;
  setTaskTypeFilter: (filter: HousekeepingTask['task'] | 'all') => void;
  setAssigneeFilter: (assigneeId: string | null) => void;
  setCreateDialog: (open: boolean) => void;
  setNewTask: (task: {
    roomId: string;
    task: HousekeepingTask['task'];
    assignedToUserId: string;
    notes: string;
  }) => void;
  setEditMode: (editMode: boolean) => void;
  setEditTaskData: (data: Partial<HousekeepingTask>) => void;
  setAssignForm: (form: { assignedToUserId: string; }) => void;
  handleStartTask: (taskId: string, task: HousekeepingTask) => void;
  handleCompleteTask: (taskId: string, task: HousekeepingTask) => void;
  handleResetTask: (taskId: string, task: HousekeepingTask) => void;
  handleConfirmStatusChange: () => Promise<void>;
  handleCloseStatusChangeConfirm: () => void;
  handleCreateTask: () => Promise<void>;
  handleViewTask: (task: HousekeepingTask) => void;
  handleSaveTask: () => Promise<void>;
  handleCloseViewEditDialog: () => void;
  handleOpenAssignDialog: (task: HousekeepingTask) => void;
  handleCloseAssignDialog: () => void;
  handleSubmitAssign: () => Promise<void>;
  handleCancelTask: (taskId: string) => Promise<void>;
  // handleStatusFilterClick: (status: HousekeepingTask['status']) => void;
  handlePageChange: (page: number) => void;
  handleItemsPerPageChange: (itemsPerPage: number) => void;
  handleCancelCreateTask: () => void;

  // Helper functions
  getTaskLabel: (task: HousekeepingTask['task']) => string;
  getStatusLabel: (status: HousekeepingTask['status']) => string;
  getStatusColor: (status: HousekeepingTask['status']) => string;
  getStatusChipColor: (status: HousekeepingTask['status']) => string;
  getRoomNumber: (roomId: string) => string;
}

const HousekeepingView: React.FC<HousekeepingViewProps> = ({
  // Data
  tasks,
  allTasksCount,
  rooms,
  users,
  // statistics,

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
  statusChangeConfirm,
  newTask,

  // Pagination
  currentPage,
  itemsPerPage,

  // Actions
  setStatusFilter,
  setTaskTypeFilter,
  setAssigneeFilter,
  setStartDate,
  setEndDate,
  handleSearch,
  setCreateDialog,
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
}) => {
  // Suppress unused variable warnings - these handlers are used in Controller's DialogConfirm
  void statusChangeConfirm;
  void handleConfirmStatusChange;
  void handleCloseStatusChangeConfirm;

  return (
    <Box sx={{
      width: '100%',
      maxWidth: 'none',
      p: { xs: 1, md: 2 },
      bgcolor: 'background.default',
      minHeight: '100vh'
    }}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: { xs: 1.5, sm: 2 },
          mb: { xs: 3, md: 4 },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            งานแม่บ้าน
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
            จัดการงานทำความสะอาดและดูแลห้องพัก
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateDialog(true)}
          sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
        >
          สร้างงาน
        </Button>
      </Box>

      {/* Statistics Cards - Flat Design */}
      {/* <Box sx={{ mb: 2, display: 'grid', gap: 1.25, gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
        <Card
          onClick={() => handleStatusFilterClick(TaskStatus.PENDING)}
          sx={{
            bgcolor: statusFilter === 'pending' ? alpha('#ff9800', 0.06) : 'background.paper',
            border: 'none',
            borderRadius: 2,
            boxShadow: 'none',
            cursor: 'pointer',
            '&:hover': {
              bgcolor: statusFilter === 'pending'
                ? alpha('#ff9800', 0.08)
                : (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#FAFBFD'
            }
          }}
        >
          <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
            <Box sx={{ fontSize: 18, mb: 0.25 }}><Schedule /></Box>
            <Typography variant="h6" fontWeight="700" sx={{ color: '#ff9800', mb: 0.15, fontSize: '1rem' }}>
              {statistics.pendingTasks}
            </Typography>
            <Typography variant="body2" color="text.secondary">งานรอทำ</Typography>
          </CardContent>
        </Card>

        <Card
          onClick={() => handleStatusFilterClick(TaskStatus.IN_PROGRESS)}
          sx={{
            bgcolor: statusFilter === 'in_progress' ? alpha('#2196f3', 0.06) : 'background.paper',
            border: 'none',
            borderRadius: 2,
            boxShadow: 'none',
            cursor: 'pointer',
            '&:hover': {
              bgcolor: statusFilter === 'in_progress'
                ? alpha('#2196f3', 0.08)
                : (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#FAFBFD'
            }
          }}
        >
          <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
            <Box sx={{ fontSize: 18, mb: 0.25 }}><PlayArrow /></Box>
            <Typography variant="h6" fontWeight="700" sx={{ color: '#2196f3', mb: 0.15, fontSize: '1rem' }}>
              {statistics.inProgressTasks}
            </Typography>
            <Typography variant="body2" color="text.secondary">กำลังทำ</Typography>
          </CardContent>
        </Card>

        <Card
          onClick={() => handleStatusFilterClick(TaskStatus.COMPLETED)}
          sx={{
            bgcolor: statusFilter === 'completed' ? alpha('#4caf50', 0.06) : 'background.paper',
            border: 'none',
            borderRadius: 2,
            boxShadow: 'none',
            cursor: 'pointer',
            '&:hover': {
              bgcolor: statusFilter === 'completed'
                ? alpha('#4caf50', 0.08)
                : (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#FAFBFD'
            }
          }}
        >
          <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
            <Box sx={{ fontSize: 18, mb: 0.25 }}><CheckCircle /></Box>
            <Typography variant="h6" fontWeight="700" sx={{ color: '#4caf50', mb: 0.15, fontSize: '1rem' }}>
              {statistics.completedTasksToday}
            </Typography>
            <Typography variant="body2" color="text.secondary">งานเสร็จ</Typography>
          </CardContent>
        </Card>

        <Card
          sx={{
            bgcolor: 'background.paper',
            border: 'none',
            borderRadius: 2,
            boxShadow: 'none',
          }}
        >
          <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
            <Box sx={{ fontSize: 18, mb: 0.25 }}><CleaningServices /></Box>
            <Typography variant="h6" fontWeight="700" sx={{ color: '#f44336', mb: 0.15, fontSize: '1rem' }}>
              {statistics.roomsNeedingCleaning}
            </Typography>
            <Typography variant="body2" color="text.secondary">ห้องต้องทำ</Typography>
          </CardContent>
        </Card>

        <Card
          sx={{
            bgcolor: 'background.paper',
            border: 'none',
            borderRadius: 2,
            boxShadow: 'none',
          }}
        >
          <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
            <Box sx={{ fontSize: 18, mb: 0.25 }}><Person /></Box>
            <Typography variant="h6" fontWeight="700" sx={{ color: '#9c27b0', mb: 0.15, fontSize: '1rem' }}>
              {statistics.availableStaff}
            </Typography>
            <Typography variant="body2" color="text.secondary">พนักงาน</Typography>
          </CardContent>
        </Card>
      </Box> */}

      {/* Main Content Card */}
      <Card sx={{ mb: 3, borderRadius: 2, boxShadow: 'none', border: 'none', bgcolor: 'background.paper', p: 0 }}>
        <CardContent sx={{ p: { xs: 1.25, md: 2.5 } }}>
          {/* Filters & Actions */}
          <Box sx={{ mb: 1 }}>
            <Grid container spacing={1} alignItems="flex-end">
              <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                  <DatePicker
                    label="วันเริ่มต้น"
                    value={startDate}
                    onChange={setStartDate}
                    format="dd/MM/yyyy"
                    slotProps={{
                      textField: {
                        size: 'medium',
                        fullWidth: true
                      }
                    }}
                  />
                </LocalizationProvider>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                  <DatePicker
                    label="วันสิ้นสุด"
                    value={endDate}
                    onChange={setEndDate}
                    format="dd/MM/yyyy"
                    slotProps={{
                      textField: {
                        size: 'medium',
                        fullWidth: true
                      }
                    }}
                  />
                </LocalizationProvider>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                <FormControl fullWidth size="medium">
                  <InputLabel>กรองตามสถานะ</InputLabel>
                  <Select
                    value={statusFilter}
                    label="กรองตามสถานะ"
                    onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  >
                    <MenuItem value="all">ทั้งหมด</MenuItem>
                    <MenuItem value="pending">รอดำเนินการ</MenuItem>
                    <MenuItem value="in_progress">กำลังทำ</MenuItem>
                    <MenuItem value="completed">เสร็จสิ้น</MenuItem>
                    <MenuItem value="cancelled">ยกเลิก</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                <FormControl fullWidth size="medium">
                  <InputLabel>กรองตามประเภท</InputLabel>
                  <Select
                    value={taskTypeFilter}
                    label="กรองตามประเภท"
                    onChange={(e) => setTaskTypeFilter(e.target.value as typeof taskTypeFilter)}
                  >
                    <MenuItem value="all">ทั้งหมด</MenuItem>
                    <MenuItem value="cleaning">ทำความสะอาดปกติ</MenuItem>
                    <MenuItem value="deep_clean">ทำความสะอาดลึก</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                <FormControl fullWidth size="medium">
                  <InputLabel>ผู้รับผิดชอบ</InputLabel>
                  <Select
                    value={assigneeFilter || 'all'}
                    label="ผู้รับผิดชอบ"
                    onChange={(e) => setAssigneeFilter(e.target.value === 'all' ? null : e.target.value)}
                  >
                    <MenuItem value="all">ทั้งหมด</MenuItem>
                    {users.map((user) => (
                      <MenuItem key={user.id} value={user.id}>
                        {user.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid
                size={{ xs: 12, sm: 12, md: 2 }}
                sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}
              >
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleSearch}
                  sx={{
                    minWidth: { xs: 0, md: 100 },
                    width: { xs: '100%', md: 'auto' },
                    alignSelf: 'flex-end',
                  }}
                >
                  ค้นหา
                </Button>
              </Grid>
            </Grid>
          </Box>

          <Divider sx={{ my: 3 }} />

          {/* Active Filters */}
          {/* {(statusFilter !== 'all' || taskTypeFilter !== 'all' || assigneeFilter) && (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.25 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mr: 1, alignSelf: 'center' }}>
                ตัวกรองที่ใช้:
              </Typography>
              {statusFilter !== 'all' && (
                <Chip
                  label={getStatusLabel(statusFilter)}
                  onDelete={() => setStatusFilter('all')}
                  size="small"
                  variant="outlined"
                />
              )}
              {taskTypeFilter !== 'all' && (
                <Chip
                  label={getTaskLabel(taskTypeFilter)}
                  onDelete={() => setTaskTypeFilter('all')}
                  size="small"
                  variant="outlined"
                />
              )}
              {assigneeFilter && (
                <Chip
                  label={`ผู้รับผิดชอบ: ${users.find(user => user.id === assigneeFilter)?.name || 'ไม่ระบุ'}`}
                  onDelete={() => setAssigneeFilter(null)}
                  size="small"
                  variant="outlined"
                />
              )}
            </Box>
          )} */}

          {/* Tasks Grid - Flat Design with Equal Height */}
          {tasks.length > 0 ? (
            <Grid container spacing={1.5}>
              {tasks.map((task) => (
                <Grid size={{ xs: 12, md: 6, lg: 4 }} key={task.id}>
                  <Card
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 2,
                      boxShadow: 'none',
                      bgcolor: 'background.paper',
                      cursor: 'pointer',
                      '&:hover': {
                        bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#FAFBFD',
                        borderColor: 'primary.main',
                      },
                      transition: 'all 0.2s',
                    }}
                    onClick={() => handleViewTask(task)}
                  >
                    <CardContent sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                      {/* Header */}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                        <Box sx={{ display: 'flex', gap: 1.5 }}>
                          <Box sx={{ color: 'primary.main', mt: 0.25 }}>
                            <Hotel />
                          </Box>
                          <Box>
                            <Typography variant="h6" fontWeight="bold" sx={{ mb: 0.25 }}>
                              ห้อง {getRoomNumber(task.roomId)}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {getTaskLabel(task.task)}
                            </Typography>
                          </Box>
                        </Box>
                        <Chip
                          label={getStatusLabel(task.status)}
                          size="small"
                          sx={{
                            bgcolor: getStatusChipColor(task.status),
                            color: getStatusColor(task.status),
                            fontWeight: 600,
                          }}
                        />

                      </Box>

                      {/* Details */}
                      <Box sx={{ mb: 1.5, flexGrow: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                          <Person sx={{ fontSize: 16, color: 'text.secondary' }} />
                          <Typography variant="caption" color="text.secondary">
                            ผู้รับผิดชอบ:
                          </Typography>
                          <Typography variant="caption" fontWeight="600">
                            <Typography variant="caption" fontWeight="600">
                              {users.find(u => u.id === task.assignedToUserId)?.name || '-'}
                            </Typography>
                          </Typography>
                        </Box>

                        {task.notes && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                            {task.notes}
                          </Typography>
                        )}
                      </Box>

                      {/* Actions */}
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 'auto' }}>
                        {/* Main action buttons */}
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          {task.status === 'pending' && task.assignedToUserId === null && (
                            <Button
                              color="secondary"
                              variant="contained"
                              size="small"
                              sx={{ flex: 1 }}
                              startIcon={<ErrorOutline />}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenAssignDialog(task);
                              }}
                            >
                              กรุณาเลือกแม่บ้าน
                            </Button>
                          )}
                          {task.status === 'pending' && task.assignedToUserId !== null && (
                            <>
                              <Button
                                variant="outlined"
                                size="small"
                                sx={{ flex: 1 }}
                                onClick={(e) => {
                                  e.stopPropagation();

                                  handleViewTask(task);
                                  setEditMode(true);
                                }}
                              >
                                แก้ไข
                              </Button>
                              <Button
                                variant="contained"
                                size="small"
                                sx={{ flex: 1 }}
                                startIcon={<PlayArrow />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStartTask(task.id, task);
                                }}
                              >
                                เริ่มงาน
                              </Button>
                            </>
                          )}
                          {task.status === 'in_progress' && (
                            <>
                              <Button
                                variant="outlined"
                                size="small"
                                sx={{ flex: 1 }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleResetTask(task.id, task);
                                }}
                              >
                                ย้อนกลับ
                              </Button>
                              <Button
                                variant="contained"
                                size="small"
                                sx={{
                                  flex: 1,
                                  color: 'common.white',
                                  '&:hover': { color: 'common.white' },
                                }}
                                color="success"
                                startIcon={<CheckCircle />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCompleteTask(task.id, task);
                                }}
                              >
                                เสร็จสิ้น
                              </Button>
                            </>
                          )}
                          {task.status === 'completed' && (
                            <Box sx={{ textAlign: 'center', width: '100%', py: 0.5 }}>
                              <Typography variant="caption" color="success.main" fontWeight="600">
                                ✓ งานเสร็จสมบูรณ์
                              </Typography>
                            </Box>
                          )}
                        </Box>

                        {/* Cancel button - separate row for better visibility */}
                        {task.status !== 'completed' && task.status !== 'cancelled' && (
                          <Button
                            variant="text"
                            size="small"
                            fullWidth
                            color="error"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCancelTask(task.id);
                            }}
                            sx={{
                              fontSize: '0.75rem',
                              py: 0.5,
                              minHeight: 'auto',
                            }}
                          >
                            ยกเลิกงาน
                          </Button>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Alert severity="info">
              ไม่พบงานที่ตรงกับเงื่อนไข
            </Alert>
          )}

          {/* Pagination */}
          {allTasksCount > 0 && (
            <Pagination
              totalItems={allTasksCount}
              currentPage={currentPage}
              itemsPerPage={itemsPerPage}
              onPageChange={handlePageChange}
              onItemsPerPageChange={handleItemsPerPageChange}
              itemLabel="งาน"
              itemsPerPageOptions={[9, 18, 27, 36]}
              showResultsInfo={true}
              showItemsPerPageSelector={true}
            />
          )}
        </CardContent>
      </Card>

      {/* Create Task Dialog */}
      <Dialog open={createDialog} onClose={() => setCreateDialog(false)} maxWidth="sm" fullWidth
        disablePortal={false}
      >
        <DialogTitle>
          <Typography component={'div'} variant="h6" fontWeight="bold">
            สร้างงานใหม่
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <FormControl fullWidth>
              <InputLabel>ห้อง</InputLabel>
              <Select
                value={newTask.roomId}
                label="ห้อง"
                onChange={(e) => setNewTask({ ...newTask, roomId: e.target.value })}
              >
                {rooms.map((room) => (
                  <MenuItem key={room.id} value={room.id}>
                    ห้อง {room.number} (ชั้น {room.floor})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>ประเภทงาน</InputLabel>
              <Select
                value={newTask.task}
                label="ประเภทงาน"
                onChange={(e) => setNewTask({ ...newTask, task: e.target.value as HousekeepingTask['task'] })}
              >
                <MenuItem value="cleaning">ทำความสะอาดปกติ</MenuItem>
                <MenuItem value="deep_clean">ทำความสะอาดลึก</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <Autocomplete
                value={users.find(u => u.id === newTask.assignedToUserId) || null}
                onChange={(_, newValue) => {
                  setNewTask({
                    ...newTask,
                    assignedToUserId: newValue ? newValue.id : '',
                  });
                }}
                options={users}
                getOptionLabel={(option) => option?.name}
                isOptionEqualToValue={(option, value) => option?.id === value.id}
                renderInput={(params) => <TextField {...params} label="ผู้รับผิดชอบ" />}
              />
            </FormControl>


            <TextField
              fullWidth
              label="หมายเหตุ"
              multiline
              rows={3}
              value={newTask.notes}
              onChange={(e) => setNewTask({ ...newTask, notes: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            handleCancelCreateTask();
            setCreateDialog(false);
          }}>
            ยกเลิก
          </Button>
          <Button
            onClick={handleCreateTask}
            variant="contained"
            disabled={!newTask.roomId}
          >
            สร้างงาน
          </Button>
        </DialogActions>
      </Dialog>

      {/* View/Edit Task Dialog */}
      <Dialog
        open={viewEditDialog}
        onClose={handleCloseViewEditDialog}
        disablePortal={false}
        maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography component={'div'} variant="h6" fontWeight="bold" sx={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            รายละเอียดงาน  {selectedTask && <Chip
              label={getStatusLabel(selectedTask.status)}
              size="small"
              sx={{
                bgcolor: getStatusChipColor(selectedTask.status),
                color: getStatusColor(selectedTask.status),
                fontWeight: 600,
              }}
            />}
          </Typography>
        </DialogTitle>
        <DialogContent>
          {selectedTask && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
              {/* Task Information */}
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    ข้อมูลงาน
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="body2" color="text.secondary">ห้อง:</Typography>
                      <Typography variant="body1" fontWeight="600">
                        ห้อง {getRoomNumber(selectedTask.roomId)}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="body2" color="text.secondary">ประเภทงาน:</Typography>
                      <Typography variant="body1" fontWeight="600">
                        {getTaskLabel(selectedTask.task)}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="body2" color="text.secondary">สถานะ:</Typography>
                      <Chip
                        label={getStatusLabel(selectedTask.status)}
                        size="small"
                        sx={{
                          bgcolor: getStatusChipColor(selectedTask.status),
                          color: getStatusColor(selectedTask.status),
                          fontWeight: 600,
                        }}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="body2" color="text.secondary">ผู้รับผิดชอบ:</Typography>
                      <Typography variant="body1" fontWeight="600">
                        {users.find(u => u.id === selectedTask.assignedToUserId)?.name || '-'}
                      </Typography>
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="body2" color="text.secondary">วันที่สร้าง:</Typography>
                      <Typography variant="body1">
                        {new Date(selectedTask.createdAt).toLocaleDateString('th-TH', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </Typography>
                    </Grid>
                    {selectedTask.scheduledAt && (
                      <Grid size={{ xs: 12, md: 6 }}>
                        <Typography variant="body2" color="text.secondary">วันที่กำหนด:</Typography>
                        <Typography variant="body1">
                          {new Date(selectedTask.scheduledAt).toLocaleDateString('th-TH', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </Typography>
                      </Grid>
                    )}
                    {selectedTask.completedAt && (
                      <Grid size={{ xs: 12, md: 6 }}>
                        <Typography variant="body2" color="text.secondary">วันที่เสร็จสิ้น:</Typography>
                        <Typography variant="body1">
                          {new Date(selectedTask.completedAt).toLocaleDateString('th-TH', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </Typography>
                      </Grid>
                    )}
                    {selectedTask.notes && (
                      <Grid size={{ xs: 12 }}>
                        <Typography variant="body2" color="text.secondary">หมายเหตุ:</Typography>
                        <Typography variant="body1">
                          {selectedTask.notes}
                        </Typography>
                      </Grid>
                    )}
                  </Grid>
                </CardContent>
              </Card>

              {/* Edit Form */}
              {editMode ? (
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      แก้ไขงาน
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <FormControl fullWidth>
                          <InputLabel>ประเภทงาน</InputLabel>
                          <Select
                            value={editTaskData.task || selectedTask.task}
                            label="ประเภทงาน"
                            onChange={(e) => {
                              setEditTaskData({ ...editTaskData, task: e.target.value as HousekeepingTask['task'] });
                            }}
                          >
                            <MenuItem value="cleaning">ทำความสะอาด</MenuItem>
                            <MenuItem value="deep_clean">ทำความสะอาดลึก</MenuItem>
                            <MenuItem value="maintenance">ซ่อมแซม</MenuItem>
                            <MenuItem value="inspection">ตรวจสอบ</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid size={{ xs: 12, md: 6 }}>
                        {/* <FormControl fullWidth>
                          <InputLabel>ผู้รับผิดชอบ</InputLabel>
                          <Select
                            value={editTaskData.assignedToUserId || selectedTask.assignedToUserId || ''}
                            label="ผู้รับผิดชอบ"
                            onChange={(e) => {
                              setEditTaskData({ ...editTaskData, assignedToUserId: e.target.value });
                            }}
                          >
                            {users.map((user) => (
                              <MenuItem key={user.id} value={user.id}>
                                {user.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl> */}
                        <FormControl fullWidth>
                          <Autocomplete
                            value={
                              users.find(u => u.id === (editTaskData.assignedToUserId || selectedTask?.assignedToUserId)) || null
                            }
                            onChange={(_, newValue) => {
                              setEditTaskData({
                                ...editTaskData,
                                assignedToUserId: newValue ? newValue.id : '',
                              });
                            }}
                            options={users}
                            getOptionLabel={(option) => option?.name}
                            isOptionEqualToValue={(option, value) => option?.id === value.id}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label="ผู้รับผิดชอบ"
                                placeholder="-- เลือกผู้รับผิดชอบ --"
                              />
                            )}
                            clearOnEscape
                          />
                        </FormControl>
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <TextField
                          fullWidth
                          label="หมายเหตุ"
                          multiline
                          rows={3}
                          value={editTaskData.notes || ''}
                          onChange={(e) => {
                            setEditTaskData({ ...editTaskData, notes: e.target.value });
                          }}
                        />
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              ) : null}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {editMode ? (
            <>
              <Button onClick={handleCloseViewEditDialog}>
                ยกเลิก
              </Button>
              <Button
                onClick={handleSaveTask}
                variant="contained"
              >
                บันทึก
              </Button>
            </>
          ) : (
            <>
              <Button onClick={handleCloseViewEditDialog}>
                ปิด
              </Button>
              {/* แสดงปุ่มแก้ไขเฉพาะเมื่อสถานะไม่ใช่ completed */}
              {selectedTask?.status !== 'completed' && (
                <Button
                  onClick={() => setEditMode(true)}
                  variant="contained"
                >
                  แก้ไข
                </Button>
              )}
            </>
          )}
        </DialogActions>
      </Dialog>

      {/* Assign Dialog */}
      <Dialog open={assignDialog}
        disablePortal={false}
        onClose={handleCloseAssignDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Typography component={'div'} variant="h6" fontWeight="bold">
            มอบหมายแม่บ้าน
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <FormControl fullWidth>
              <Autocomplete
                value={users.find(u => u.id === assignForm.assignedToUserId) || null}
                onChange={(_, newValue) => {
                  setAssignForm({ assignedToUserId: newValue ? newValue.id : '' });
                }}
                options={users}
                getOptionLabel={(option) => option?.name}
                isOptionEqualToValue={(option, value) => option?.id === value.id}
                renderInput={(params) => <TextField {...params} label="แม่บ้าน" placeholder="-- เลือกแม่บ้าน --" />}
                clearOnEscape
              />
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAssignDialog}>
            ยกเลิก
          </Button>
          <Button
            onClick={handleSubmitAssign}
            variant="contained"
          >
            บันทึก
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default HousekeepingView;