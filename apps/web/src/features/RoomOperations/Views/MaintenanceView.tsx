import { observer } from 'mobx-react-lite';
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
    Alert,
    alpha,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { th } from 'date-fns/locale';
import Grid from '@mui/material/Grid2';
import {
    PlayArrow,
    CheckCircle,
    Add,
    Person,
    // Schedule,
    // Warning,
    AttachMoney,
    ErrorOutline,
    Edit,
} from '@mui/icons-material';
import { MaintenanceTaskStatus, MaintenanceTaskPriority, MaintenanceTaskType, type MaintenanceTask } from '@/stores';
import {
    getTaskStatusText,
    getTaskStatusColor,
    getTaskStatusChipColor,
    getPriorityText,
    getPriorityColor,
    getTaskTypeText,
    getTaskTypeIcon,
} from '@/constants/RoomOperations/maintenanceTaskConstants';
import DialogConfirm from '@/components/DialogConfirm';
import { pageSubtitleSx } from '@/constants/pageTypography';
import type { SelectChangeEvent } from '@mui/material';
import { RoomResponseDto } from '@hms/shared';
import Pagination from '../../../components/common/Pagination';

interface MaintenanceViewProps {
    // Data props
    filteredTasks: MaintenanceTask[];
    allTasksCount: number;
    statusFilter: MaintenanceTaskStatus | 'all';
    priorityFilter: MaintenanceTaskPriority | 'all';
    startDate: Date | null;
    endDate: Date | null;
    setStartDate: (date: Date | null) => void;
    setEndDate: (date: Date | null) => void;
    handleSearch: () => void;
    stats: {
        total: number;
        pending: number;
        inProgress: number;
        completed: number;
    };

    // Pagination
    currentPage: number;
    itemsPerPage: number;

    // Dialog states
    createDialog: boolean;
    detailDialog: boolean;
    assignDialog: boolean;
    confirmDialog: boolean;
    statusChangeConfirm: {
        open: boolean;
        taskId: string;
        action: 'start' | 'complete' | 'reset';
        title: string;
        message: string;
    };
    selectedTask: MaintenanceTask | null;

    // Form state
    newTask: {
        roomNumber: string;
        title: string;
        taskType: MaintenanceTaskType;
        description: string;
        priority: MaintenanceTaskPriority;
        assignedTo: string;
        isExternalContractor: boolean;
        externalContractorName: string;
        estimatedCost: string;
    };
    setNewTask: React.Dispatch<React.SetStateAction<{
        roomNumber: string;
        title: string;
        taskType: MaintenanceTaskType;
        description: string;
        priority: MaintenanceTaskPriority;
        assignedTo: string;
        isExternalContractor: boolean;
        externalContractorName: string;
        estimatedCost: string;
    }>>;
    assignForm: {
        assignedTo: string;
        isExternalContractor: boolean;
        externalContractorName: string;
    };
    setAssignForm: React.Dispatch<React.SetStateAction<{
        assignedTo: string;
        isExternalContractor: boolean;
        externalContractorName: string;
    }>>;

    // Stores (passed as props to avoid direct import)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    roomsStore: any;  // Use any to avoid type complexity
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    usersStore: any;  // Use any to avoid type complexity

    // Filter handlers
    onStatusFilterChange: (event: SelectChangeEvent<string>) => void;
    onPriorityFilterChange: (event: SelectChangeEvent<string>) => void;
    onToggleStatusFilter: (status: MaintenanceTaskStatus) => void;
    onTogglePriorityFilter: (priority: MaintenanceTaskPriority) => void;
    onClearStatusFilter: () => void;
    onClearPriorityFilter: () => void;

    // Status change handlers
    onStartTask: (taskId: string) => void;
    onCompleteTask: (taskId: string) => void;
    onResetToPending: (taskId: string) => void;
    onCancelTask: (taskId: string) => void;
    onConfirmStatusChange: () => void;

    // Create task handlers
    onOpenCreateDialog: () => void;
    onCloseCreateDialog: () => void;
    onSubmitForm: () => void;
    onConfirmCreate: () => void;
    onCancelCreate: () => void;

    // Detail dialog handlers
    onViewDetail: (task: MaintenanceTask) => void;
    onCloseDetail: () => void;

    // Assign dialog handlers
    onOpenAssignDialog: (task: MaintenanceTask) => void;
    onCloseAssignDialog: () => void;
    onSubmitAssign: () => void;

    // Status change confirm handlers
    onCloseStatusChangeConfirm: () => void;

    // Pagination handlers
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (itemsPerPage: number) => void;
}

export const MaintenanceView = observer(({
    filteredTasks,
    allTasksCount,
    statusFilter,
    priorityFilter,
    startDate,
    endDate,
    setStartDate,
    setEndDate,
    handleSearch,
    // stats,
    currentPage,
    itemsPerPage,
    createDialog,
    detailDialog,
    assignDialog,
    confirmDialog,
    statusChangeConfirm,
    selectedTask,
    newTask,
    setNewTask,
    assignForm,
    setAssignForm,
    roomsStore,
    usersStore,
    onStatusFilterChange,
    onPriorityFilterChange,
    // onToggleStatusFilter,
    // onTogglePriorityFilter,
    // onClearStatusFilter,
    // onClearPriorityFilter,
    onStartTask,
    onCompleteTask,
    onResetToPending,
    onCancelTask,
    onConfirmStatusChange,
    onOpenCreateDialog,
    onCloseCreateDialog,
    onSubmitForm,
    onConfirmCreate,
    onCancelCreate,
    onViewDetail,
    onCloseDetail,
    onOpenAssignDialog,
    onCloseAssignDialog,
    onSubmitAssign,
    onCloseStatusChangeConfirm,
    onPageChange,
    onItemsPerPageChange,
}: MaintenanceViewProps) => {
    // All state and logic are now in Controller - View is presentation only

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
                        งานซ่อมบำรุง
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        จัดการงานซ่อมแซมและบำรุงรักษาห้องพัก
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={onOpenCreateDialog}
                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                >
                    สร้างงาน
                </Button>
            </Box>

            {/* Statistics Cards - Flat Design */}
            {/* <Box sx={{ mb: 2, display: 'grid', gap: 1.25, gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
                <Card
                    onClick={() => onToggleStatusFilter(MaintenanceTaskStatus.PENDING)}
                    sx={{
                        bgcolor: statusFilter === MaintenanceTaskStatus.PENDING ? alpha('#ff9800', 0.06) : 'background.paper',
                        border: 'none',
                        borderRadius: 2,
                        boxShadow: 'none',
                        cursor: 'pointer',
                        '&:hover': {
                            bgcolor: statusFilter === MaintenanceTaskStatus.PENDING
                                ? alpha('#ff9800', 0.08)
                                : (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#FAFBFD'
                        }
                    }}
                >
                    <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
                        <Box sx={{ fontSize: 18, mb: 0.25 }}><Schedule /></Box>
                        <Typography variant="h6" fontWeight="700" sx={{ color: '#ff9800', mb: 0.15, fontSize: '1rem' }}>
                            {stats.pending}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">งานรอทำ</Typography>
                    </CardContent>
                </Card>

                <Card
                    onClick={() => onToggleStatusFilter(MaintenanceTaskStatus.IN_PROGRESS)}
                    sx={{
                        bgcolor: statusFilter === MaintenanceTaskStatus.IN_PROGRESS ? alpha('#2196f3', 0.06) : 'background.paper',
                        border: 'none',
                        borderRadius: 2,
                        boxShadow: 'none',
                        cursor: 'pointer',
                        '&:hover': {
                            bgcolor: statusFilter === MaintenanceTaskStatus.IN_PROGRESS
                                ? alpha('#2196f3', 0.08)
                                : (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#FAFBFD'
                        }
                    }}
                >
                    <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
                        <Box sx={{ fontSize: 18, mb: 0.25 }}><PlayArrow /></Box>
                        <Typography variant="h6" fontWeight="700" sx={{ color: '#2196f3', mb: 0.15, fontSize: '1rem' }}>
                            {stats.inProgress}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">กำลังทำ</Typography>
                    </CardContent>
                </Card>

                <Card
                    onClick={() => onToggleStatusFilter(MaintenanceTaskStatus.COMPLETED)}
                    sx={{
                        bgcolor: statusFilter === MaintenanceTaskStatus.COMPLETED ? alpha('#4caf50', 0.06) : 'background.paper',
                        border: 'none',
                        borderRadius: 2,
                        boxShadow: 'none',
                        cursor: 'pointer',
                        '&:hover': {
                            bgcolor: statusFilter === MaintenanceTaskStatus.COMPLETED
                                ? alpha('#4caf50', 0.08)
                                : (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#FAFBFD'
                        }
                    }}
                >
                    <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
                        <Box sx={{ fontSize: 18, mb: 0.25 }}><CheckCircle /></Box>
                        <Typography variant="h6" fontWeight="700" sx={{ color: '#4caf50', mb: 0.15, fontSize: '1rem' }}>
                            {stats.completed}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">เสร็จสิ้น</Typography>
                    </CardContent>
                </Card>

                <Card
                    onClick={() => onTogglePriorityFilter(MaintenanceTaskPriority.URGENT)}
                    sx={{
                        bgcolor: priorityFilter === MaintenanceTaskPriority.URGENT ? alpha('#d32f2f', 0.06) : 'background.paper',
                        border: 'none',
                        borderRadius: 2,
                        boxShadow: 'none',
                        cursor: 'pointer',
                        '&:hover': {
                            bgcolor: priorityFilter === MaintenanceTaskPriority.URGENT
                                ? alpha('#d32f2f', 0.08)
                                : (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#FAFBFD'
                        }
                    }}
                >
                    <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
                        <Box sx={{ fontSize: 18, mb: 0.25 }}><Warning /></Box>
                        <Typography variant="h6" fontWeight="700" sx={{ color: '#d32f2f', mb: 0.15, fontSize: '1rem' }}>
                            {filteredTasks.filter(t => t.priority === MaintenanceTaskPriority.URGENT).length}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">เร่งด่วน</Typography>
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
                                        onChange={onStatusFilterChange}
                                    >
                                        <MenuItem value="all">ทั้งหมด</MenuItem>
                                        <MenuItem value={MaintenanceTaskStatus.PENDING}>รอดำเนินการ</MenuItem>
                                        <MenuItem value={MaintenanceTaskStatus.IN_PROGRESS}>กำลังดำเนินการ</MenuItem>
                                        <MenuItem value={MaintenanceTaskStatus.COMPLETED}>เสร็จสิ้น</MenuItem>
                                        <MenuItem value={MaintenanceTaskStatus.CANCELLED}>ยกเลิก</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>

                            <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                                <FormControl fullWidth size="medium">
                                    <InputLabel>กรองตามความเร่งด่วน</InputLabel>
                                    <Select
                                        value={priorityFilter}
                                        label="กรองตามความเร่งด่วน"
                                        onChange={onPriorityFilterChange}
                                    >
                                        <MenuItem value="all">ทั้งหมด</MenuItem>
                                        <MenuItem value={MaintenanceTaskPriority.URGENT}>ด่วนมาก</MenuItem>
                                        <MenuItem value={MaintenanceTaskPriority.HIGH}>สูง</MenuItem>
                                        <MenuItem value={MaintenanceTaskPriority.MEDIUM}>ปานกลาง</MenuItem>
                                        <MenuItem value={MaintenanceTaskPriority.LOW}>ต่ำ</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>

                            <Grid
                                size={{ xs: 12, sm: 12, md: 4 }}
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

                    {/* Results Info */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25, flexWrap: 'wrap', gap: 1 }}>
                        <Typography variant="subtitle1" color="text.secondary" sx={{ fontSize: '0.95rem' }}>
                            แสดงผล {filteredTasks.length} งาน
                        </Typography>
                        {/* {(statusFilter !== 'all' || priorityFilter !== 'all') && (
                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                {statusFilter !== 'all' && (
                                    <Chip
                                        label={getTaskStatusText(statusFilter as MaintenanceTaskStatus)}
                                        onDelete={onClearStatusFilter}
                                        size="small"
                                        variant="outlined"
                                    />
                                )}
                                {priorityFilter !== 'all' && (
                                    <Chip
                                        label={getPriorityText(priorityFilter as MaintenanceTaskPriority)}
                                        onDelete={onClearPriorityFilter}
                                        size="small"
                                        variant="outlined"
                                    />
                                )}
                            </Box>
                        )} */}
                    </Box>

                    {/* Tasks Grid - Flat Design with Equal Height */}
                    {filteredTasks.length > 0 ? (
                        <Grid container spacing={1.5}>
                            {filteredTasks.map((task) => {
                                const TypeIcon = getTaskTypeIcon(task.taskType);
                                const priorityColor = getPriorityColor(task.priority);
                                const statusColor = getTaskStatusColor(task.status);
                                const chipBgColor = getTaskStatusChipColor(task.status);

                                return (
                                    <Grid size={{ xs: 12, md: 6, lg: 4 }} key={task.id}>
                                        <Card
                                            onClick={() => onViewDetail(task)}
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
                                        >
                                            <CardContent sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                                                {/* Header */}
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                                                    <Box sx={{ display: 'flex', gap: 1.5 }}>
                                                        <Box sx={{ color: 'primary.main', mt: 0.25 }}>
                                                            <Box component={TypeIcon} sx={{ fontSize: 24 }} />
                                                        </Box>
                                                        <Box>
                                                            <Typography variant="h6" fontWeight="bold" sx={{ mb: 0.25 }}>
                                                                {task.title}
                                                            </Typography>
                                                            <Typography variant="body2" color="text.secondary">
                                                                ห้อง {task.room?.number || '-'}
                                                            </Typography>
                                                        </Box>
                                                    </Box>
                                                    <Chip
                                                        label={getTaskStatusText(task.status)}
                                                        size="small"
                                                        sx={{
                                                            bgcolor: chipBgColor,
                                                            color: statusColor,
                                                            fontWeight: 600,
                                                        }}
                                                    />
                                                </Box>

                                                {/* Priority Badge */}
                                                <Box sx={{ mb: 1 }}>
                                                    <Chip
                                                        label={getPriorityText(task.priority)}
                                                        size="small"
                                                        sx={{
                                                            bgcolor: alpha(priorityColor, 0.1),
                                                            color: priorityColor,
                                                            fontWeight: 'bold',
                                                            fontSize: '0.7rem',
                                                        }}
                                                    />
                                                </Box>

                                                {/* Details */}
                                                <Box sx={{ mb: 1.5, flexGrow: 1 }}>
                                                    {task.description && (
                                                        <Typography variant="body2" fontWeight="500" sx={{ mb: 1 }}>
                                                            {task.description}
                                                        </Typography>
                                                    )}

                                                    {(task.assignedToUser || task.isExternalContractor) && (
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                                            <Person sx={{ fontSize: 16, color: 'text.secondary' }} />
                                                            <Typography variant="caption" color="text.secondary">
                                                                ผู้รับผิดชอบ:
                                                            </Typography>
                                                            <Typography variant="caption" fontWeight="600">
                                                                {task.isExternalContractor
                                                                    ? (task.externalContractorName || 'ช่างภายนอก')
                                                                    : (task.assignedToUser?.name || '-')
                                                                }
                                                            </Typography>
                                                            {task.isExternalContractor && (
                                                                <Chip
                                                                    label="ภายนอก"
                                                                    size="small"
                                                                    sx={{ height: 18, fontSize: '0.65rem' }}
                                                                    color="warning"
                                                                    variant="outlined"
                                                                />
                                                            )}
                                                        </Box>
                                                    )}

                                                    {task.estimatedCost && (
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                            <AttachMoney sx={{ fontSize: 16, color: 'text.secondary' }} />
                                                            <Typography variant="caption" color="text.secondary">
                                                                {task.status === MaintenanceTaskStatus.COMPLETED && task.actualCost
                                                                    ? `ค่าใช้จ่ายจริง: ฿${task.actualCost.toLocaleString()}`
                                                                    : `ประมาณการ: ฿${task.estimatedCost.toLocaleString()}`
                                                                }
                                                            </Typography>
                                                        </Box>
                                                    )}
                                                </Box>

                                                {/* Actions */}
                                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 'auto' }}>
                                                    {/* Main action buttons */}
                                                    <Box sx={{ display: 'flex', gap: 1 }}>
                                                        {/* ถ้ายังไม่มีผู้รับผิดชอบ (ทั้งช่างในและช่างนอก) */}
                                                        {task.status === MaintenanceTaskStatus.PENDING && !task.assignedToUserId && !(task.isExternalContractor && task.externalContractorName) && (
                                                            <Button
                                                                color="secondary"
                                                                variant="contained"
                                                                size="small"
                                                                sx={{ flex: 1 }}
                                                                startIcon={<ErrorOutline />}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    onOpenAssignDialog(task);
                                                                }}
                                                            >
                                                                กรุณาเลือกผู้รับผิดชอบ
                                                            </Button>
                                                        )}
                                                        {/* ถ้ามีผู้รับผิดชอบแล้ว (ช่างในหรือช่างนอก) */}
                                                        {task.status === MaintenanceTaskStatus.PENDING && (task.assignedToUserId || (task.isExternalContractor && task.externalContractorName)) && (
                                                            <>
                                                                <Button
                                                                    variant="outlined"
                                                                    size="small"
                                                                    sx={{ flex: 1 }}
                                                                    startIcon={<Edit />}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        onOpenAssignDialog(task);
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
                                                                        onStartTask(task.id);
                                                                    }}
                                                                >
                                                                    เริ่มงาน
                                                                </Button>
                                                            </>
                                                        )}
                                                        {(task.status === MaintenanceTaskStatus.ASSIGNED || task.status === MaintenanceTaskStatus.IN_PROGRESS) && (
                                                            <>
                                                                <Button
                                                                    variant="outlined"
                                                                    size="small"
                                                                    sx={{ flex: 1 }}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        onResetToPending(task.id);
                                                                    }}
                                                                >
                                                                    ย้อนกลับ
                                                                </Button>
                                                                <Button
                                                                    variant="contained"
                                                                    size="small"
                                                                    sx={{ flex: 1 }}
                                                                    color="success"
                                                                    startIcon={<CheckCircle />}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        onCompleteTask(task.id);
                                                                    }}
                                                                >
                                                                    เสร็จสิ้น
                                                                </Button>
                                                            </>
                                                        )}
                                                        {task.status === MaintenanceTaskStatus.COMPLETED && (
                                                            <Box sx={{ textAlign: 'center', width: '100%', py: 0.5 }}>
                                                                <Typography variant="caption" color="success.main" fontWeight="600">
                                                                    ✓ งานเสร็จสมบูรณ์
                                                                </Typography>
                                                                {task.notes && (
                                                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                                                        {task.notes}
                                                                    </Typography>
                                                                )}
                                                            </Box>
                                                        )}
                                                    </Box>

                                                    {/* Cancel button - separate row for better visibility */}
                                                    {task.status !== MaintenanceTaskStatus.COMPLETED &&
                                                        task.status !== MaintenanceTaskStatus.CANCELLED && (
                                                            <Button
                                                                variant="text"
                                                                size="small"
                                                                fullWidth
                                                                color="error"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    onCancelTask(task.id);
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
                                );
                            })}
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
                            onPageChange={onPageChange}
                            onItemsPerPageChange={onItemsPerPageChange}
                            itemLabel="งาน"
                            itemsPerPageOptions={[9, 18, 27, 36]}
                            showResultsInfo={true}
                            showItemsPerPageSelector={true}
                        />
                    )}
                </CardContent>
            </Card>

            {/* Create Task Dialog */}
            <Dialog open={createDialog} onClose={onCloseCreateDialog} maxWidth="sm" fullWidth>
                <DialogTitle>
                    <Typography variant="h6" fontWeight="bold">
                        สร้างงานซ่อมบำรุงใหม่
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
                        <FormControl fullWidth required>
                            <InputLabel>เลือกห้อง</InputLabel>
                            <Select
                                value={newTask.roomNumber}
                                label="เลือกห้อง"
                                onChange={(e) => setNewTask({ ...newTask, roomNumber: e.target.value })}
                            >
                                {roomsStore.rooms.length === 0 ? (
                                    <MenuItem value="" disabled>
                                        ไม่มีข้อมูลห้อง
                                    </MenuItem>
                                ) : (
                                    roomsStore.rooms
                                        .filter((room: RoomResponseDto) => {
                                            // Only show rooms without active maintenance tasks
                                            const hasActiveTask = filteredTasks.some(
                                                task => task.roomId === room.id &&
                                                    task.status !== MaintenanceTaskStatus.COMPLETED &&
                                                    task.status !== MaintenanceTaskStatus.CANCELLED
                                            );
                                            return !hasActiveTask;
                                        })
                                        .map((room: RoomResponseDto) => (
                                            <MenuItem key={room.id} value={room.id}>
                                                ห้อง {room.number} - {room.roomType?.name || 'N/A'} (ชั้น {room.floor})
                                            </MenuItem>
                                        ))
                                )}
                            </Select>
                        </FormControl>

                        <TextField
                            label="ชื่องาน"
                            value={newTask.title}
                            onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                            fullWidth
                            required
                            placeholder="เช่น ซ่อมแอร์, เปลี่ยนหลอดไฟ"
                        />

                        <FormControl fullWidth>
                            <InputLabel>ประเภทงาน</InputLabel>
                            <Select
                                value={newTask.taskType}
                                label="ประเภทงาน"
                                onChange={(e) => setNewTask({ ...newTask, taskType: e.target.value as MaintenanceTaskType })}
                            >
                                <MenuItem value={MaintenanceTaskType.REPAIR}>ซ่อมแซม</MenuItem>
                                <MenuItem value={MaintenanceTaskType.REPLACEMENT}>เปลี่ยนอุปกรณ์</MenuItem>
                                <MenuItem value={MaintenanceTaskType.INSPECTION}>ตรวจสอบ</MenuItem>
                                <MenuItem value={MaintenanceTaskType.PREVENTIVE}>บำรุงรักษาเชิงป้องกัน</MenuItem>
                                <MenuItem value={MaintenanceTaskType.EMERGENCY}>เหตุฉุกเฉิน</MenuItem>
                                <MenuItem value={MaintenanceTaskType.OTHER}>อื่นๆ</MenuItem>
                            </Select>
                        </FormControl>

                        <TextField
                            label="รายละเอียดงาน"
                            value={newTask.description}
                            onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                            fullWidth
                            multiline
                            rows={3}
                            placeholder="อธิบายรายละเอียดของงานที่ต้องทำ"
                        />

                        <FormControl fullWidth>
                            <InputLabel>ความสำคัญ</InputLabel>
                            <Select
                                value={newTask.priority}
                                label="ความสำคัญ"
                                onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as MaintenanceTaskPriority })}
                            >
                                <MenuItem value={MaintenanceTaskPriority.LOW}>ต่ำ</MenuItem>
                                <MenuItem value={MaintenanceTaskPriority.MEDIUM}>ปานกลาง</MenuItem>
                                <MenuItem value={MaintenanceTaskPriority.HIGH}>สูง</MenuItem>
                                <MenuItem value={MaintenanceTaskPriority.URGENT}>ด่วนมาก</MenuItem>
                            </Select>
                        </FormControl>

                        <Divider sx={{ my: 1 }}>
                            <Chip label="การมอบหมายงาน" size="small" />
                        </Divider>

                        <FormControl fullWidth>
                            <InputLabel>ประเภทช่าง</InputLabel>
                            <Select
                                value={newTask.isExternalContractor ? 'external' : 'internal'}
                                label="ประเภทช่าง"
                                onChange={(e) => {
                                    const isExternal = e.target.value === 'external';
                                    setNewTask({
                                        ...newTask,
                                        isExternalContractor: isExternal,
                                        assignedTo: isExternal ? '' : newTask.assignedTo,
                                        externalContractorName: isExternal ? newTask.externalContractorName : '',
                                    });
                                }}
                            >
                                <MenuItem value="internal">ช่างภายใน (ในระบบ)</MenuItem>
                                <MenuItem value="external">ช่างภายนอก (รับเหมา)</MenuItem>
                            </Select>
                        </FormControl>

                        {!newTask.isExternalContractor ? (
                            <FormControl fullWidth>
                                <InputLabel>มอบหมายให้ช่างภายใน</InputLabel>
                                <Select
                                    value={newTask.assignedTo}
                                    label="มอบหมายให้ช่างภายใน"
                                    onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
                                >
                                    <MenuItem value="">
                                        <em>ไม่มอบหมาย (ทำภายหลัง)</em>
                                    </MenuItem>
                                    {usersStore.maintenanceStaff.length === 0 ? (
                                        <MenuItem value="" disabled>
                                            ไม่มีช่างซ่อมบำรุงในระบบ
                                        </MenuItem>
                                    ) : (
                                        usersStore.maintenanceStaff.map((user: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                                            <MenuItem key={user.id} value={user.id}>
                                                {user.name} ({user.email})
                                            </MenuItem>
                                        ))
                                    )}
                                </Select>
                            </FormControl>
                        ) : (
                            <TextField
                                label="ชื่อช่างภายนอก / บริษัทรับเหมา"
                                value={newTask.externalContractorName}
                                onChange={(e) => setNewTask({ ...newTask, externalContractorName: e.target.value })}
                                fullWidth
                                required
                                placeholder="ระบุชื่อช่างหรือบริษัทที่รับเหมา"
                                helperText="กรุณาระบุชื่อช่างภายนอกหรือบริษัทที่รับเหมางานนี้"
                            />
                        )}

                        <TextField
                            label="ค่าใช้จ่ายประมาณการ (บาท)"
                            value={newTask.estimatedCost}
                            onChange={(e) => setNewTask({ ...newTask, estimatedCost: e.target.value })}
                            fullWidth
                            type="number"
                        />
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onCloseCreateDialog}>
                        ยกเลิก
                    </Button>
                    <Button
                        onClick={onSubmitForm}
                        variant="contained"
                        disabled={!newTask.roomNumber || !newTask.title}
                    >
                        สร้างงาน
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Confirm Dialog */}
            <DialogConfirm
                open={confirmDialog}
                action="create"
                title="ยืนยันการสร้างงาน"
                message="คุณต้องการสร้างงานซ่อมบำรุงนี้หรือไม่?"
                onClose={onCancelCreate}
                onSubmit={onConfirmCreate}
            />

            {/* Detail Dialog */}
            <Dialog open={detailDialog} onClose={onCloseDetail} maxWidth="md" fullWidth>
                <DialogTitle>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="h6" fontWeight="bold">
                            รายละเอียดงานซ่อมบำรุง
                        </Typography>
                        {selectedTask && (
                            <Chip
                                label={getTaskStatusText(selectedTask.status)}
                                size="small"
                                sx={{
                                    bgcolor: getTaskStatusChipColor(selectedTask.status),
                                    color: getTaskStatusColor(selectedTask.status),
                                    fontWeight: 600,
                                }}
                            />
                        )}
                    </Box>
                </DialogTitle>
                <DialogContent dividers>
                    {selectedTask && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                            {/* Task Info */}
                            <Box>
                                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                    ข้อมูลงาน
                                </Typography>
                                <Card variant="outlined" sx={{ p: 2 }}>
                                    <Grid container spacing={2}>
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                ชื่องาน
                                            </Typography>
                                            <Typography variant="body1" fontWeight="600">
                                                {selectedTask.title}
                                            </Typography>
                                        </Grid>
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                หมายเลขห้อง
                                            </Typography>
                                            <Typography variant="body1" fontWeight="600">
                                                {selectedTask.room?.number || '-'}
                                            </Typography>
                                        </Grid>
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                ประเภทงาน
                                            </Typography>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                                <Box component={getTaskTypeIcon(selectedTask.taskType)} sx={{ fontSize: 20, color: 'primary.main' }} />
                                                <Typography variant="body1">
                                                    {getTaskTypeText(selectedTask.taskType)}
                                                </Typography>
                                            </Box>
                                        </Grid>
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                ความเร่งด่วน
                                            </Typography>
                                            <Box sx={{ mt: 0.5 }}>
                                                <Chip
                                                    label={getPriorityText(selectedTask.priority)}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: alpha(getPriorityColor(selectedTask.priority), 0.1),
                                                        color: getPriorityColor(selectedTask.priority),
                                                        fontWeight: 'bold',
                                                    }}
                                                />
                                            </Box>
                                        </Grid>
                                        <Grid size={{ xs: 12 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                รายละเอียด
                                            </Typography>
                                            <Typography variant="body1" sx={{ mt: 0.5 }}>
                                                {selectedTask.description || '-'}
                                            </Typography>
                                        </Grid>
                                    </Grid>
                                </Card>
                            </Box>

                            {/* Assignment Info */}
                            <Box>
                                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                    ข้อมูลการมอบหมาย
                                </Typography>
                                <Card variant="outlined" sx={{ p: 2 }}>
                                    <Grid container spacing={2}>
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                ประเภทช่าง
                                            </Typography>
                                            <Box sx={{ mt: 0.5 }}>
                                                <Chip
                                                    label={selectedTask.isExternalContractor ? 'ช่างภายนอก' : 'ช่างภายใน'}
                                                    size="small"
                                                    color={selectedTask.isExternalContractor ? 'warning' : 'primary'}
                                                    variant="outlined"
                                                />
                                            </Box>
                                        </Grid>
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                ผู้รับผิดชอบ
                                            </Typography>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                                <Person sx={{ fontSize: 20, color: 'text.secondary' }} />
                                                <Typography variant="body1" fontWeight="600">
                                                    {selectedTask.isExternalContractor
                                                        ? (selectedTask.externalContractorName || 'ยังไม่ระบุชื่อ')
                                                        : (selectedTask.assignedToUser?.name || 'ยังไม่มอบหมาย')
                                                    }
                                                </Typography>
                                            </Box>
                                        </Grid>
                                        <Grid size={{ xs: 12 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                สถานะ
                                            </Typography>
                                            <Typography variant="body1" sx={{ mt: 0.5 }}>
                                                {getTaskStatusText(selectedTask.status)}
                                            </Typography>
                                        </Grid>
                                    </Grid>
                                </Card>
                            </Box>

                            {/* Cost Info */}
                            <Box>
                                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                    ข้อมูลค่าใช้จ่าย
                                </Typography>
                                <Card variant="outlined" sx={{ p: 2 }}>
                                    <Grid container spacing={2}>
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                ค่าใช้จ่ายประมาณการ
                                            </Typography>
                                            <Typography variant="body1" fontWeight="600" sx={{ mt: 0.5 }}>
                                                ฿{selectedTask.estimatedCost?.toLocaleString() || '0'}
                                            </Typography>
                                        </Grid>
                                        {selectedTask.actualCost && (
                                            <Grid size={{ xs: 12, sm: 6 }}>
                                                <Typography variant="caption" color="text.secondary">
                                                    ค่าใช้จ่ายจริง
                                                </Typography>
                                                <Typography variant="body1" fontWeight="600" color="success.main" sx={{ mt: 0.5 }}>
                                                    ฿{selectedTask.actualCost.toLocaleString()}
                                                </Typography>
                                            </Grid>
                                        )}
                                    </Grid>
                                </Card>
                            </Box>

                            {/* Notes */}
                            {selectedTask.notes && (
                                <Box>
                                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                        หมายเหตุ
                                    </Typography>
                                    <Card variant="outlined" sx={{ p: 2 }}>
                                        <Typography variant="body2">
                                            {selectedTask.notes}
                                        </Typography>
                                    </Card>
                                </Box>
                            )}

                            {/* Timestamps */}
                            <Box>
                                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                    ข้อมูลเวลา
                                </Typography>
                                <Card variant="outlined" sx={{ p: 2 }}>
                                    <Grid container spacing={2}>
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                วันที่สร้าง
                                            </Typography>
                                            <Typography variant="body2" sx={{ mt: 0.5 }}>
                                                {selectedTask.createdAt ? new Date(selectedTask.createdAt).toLocaleString('th-TH') : '-'}
                                            </Typography>
                                        </Grid>
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                อัปเดตล่าสุด
                                            </Typography>
                                            <Typography variant="body2" sx={{ mt: 0.5 }}>
                                                {selectedTask.updatedAt ? new Date(selectedTask.updatedAt).toLocaleString('th-TH') : '-'}
                                            </Typography>
                                        </Grid>
                                    </Grid>
                                </Card>
                            </Box>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={onCloseDetail}>
                        ปิด
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Assign Dialog - สำหรับเลือกผู้รับผิดชอบ */}
            <Dialog open={assignDialog} onClose={onCloseAssignDialog} maxWidth="sm" fullWidth>
                <DialogTitle>
                    <Typography variant="h6" fontWeight="bold">
                        เลือกผู้รับผิดชอบ
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
                        <FormControl fullWidth>
                            <InputLabel>ประเภทช่าง</InputLabel>
                            <Select
                                value={assignForm.isExternalContractor ? 'external' : 'internal'}
                                label="ประเภทช่าง"
                                onChange={(e) => {
                                    const isExternal = e.target.value === 'external';
                                    setAssignForm({
                                        ...assignForm,
                                        isExternalContractor: isExternal,
                                        assignedTo: isExternal ? '' : assignForm.assignedTo,
                                        externalContractorName: isExternal ? assignForm.externalContractorName : '',
                                    });
                                }}
                            >
                                <MenuItem value="internal">ช่างภายใน (ในระบบ)</MenuItem>
                                <MenuItem value="external">ช่างภายนอก (รับเหมา)</MenuItem>
                            </Select>
                        </FormControl>

                        {!assignForm.isExternalContractor ? (
                            <FormControl fullWidth>
                                <InputLabel>มอบหมายให้ช่างภายใน</InputLabel>
                                <Select
                                    value={assignForm.assignedTo}
                                    label="มอบหมายให้ช่างภายใน"
                                    onChange={(e) => setAssignForm({ ...assignForm, assignedTo: e.target.value })}
                                >
                                    <MenuItem value="">
                                        <em>เลือกช่าง</em>
                                    </MenuItem>
                                    {usersStore.maintenanceStaff.length === 0 ? (
                                        <MenuItem value="" disabled>
                                            ไม่มีช่างซ่อมบำรุงในระบบ
                                        </MenuItem>
                                    ) : (
                                        usersStore.maintenanceStaff.map((user: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                                            <MenuItem key={user.id} value={user.id}>
                                                {user.name} ({user.email})
                                            </MenuItem>
                                        ))
                                    )}
                                </Select>
                            </FormControl>
                        ) : (
                            <TextField
                                label="ชื่อช่างภายนอก / บริษัทรับเหมา"
                                value={assignForm.externalContractorName}
                                onChange={(e) => setAssignForm({ ...assignForm, externalContractorName: e.target.value })}
                                fullWidth
                                required
                                placeholder="ระบุชื่อช่างหรือบริษัทที่รับเหมา"
                                helperText="กรุณาระบุชื่อช่างภายนอกหรือบริษัทที่รับเหมางานนี้"
                            />
                        )}
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onCloseAssignDialog}>
                        ยกเลิก
                    </Button>
                    <Button
                        onClick={onSubmitAssign}
                        variant="contained"
                        disabled={!assignForm.isExternalContractor ? !assignForm.assignedTo : !assignForm.externalContractorName}
                    >
                        บันทึก
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Status Change Confirm Dialog */}
            <DialogConfirm
                open={statusChangeConfirm.open}
                action="edit"
                title={statusChangeConfirm.title}
                message={statusChangeConfirm.message}
                onClose={onCloseStatusChangeConfirm}
                onSubmit={onConfirmStatusChange}
            />
        </Box>
    );
});

export default MaintenanceView;
