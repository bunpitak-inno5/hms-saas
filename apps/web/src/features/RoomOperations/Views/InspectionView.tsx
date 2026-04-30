import { observer } from 'mobx-react-lite';
import {
  Box,
  Typography,
  Button,
  Chip,
  Card,
  CardContent,
  Divider,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import {
  Refresh as RefreshIcon,
  PlayArrow as StartIcon,
  Hotel as RoomIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { pageSubtitleSx } from '@/constants/pageTypography';
import type { InspectionTask } from '@/stores/inspectionStore';
import { InspectionTaskStatus } from '@/stores/inspectionStore';

const statusColors = {
  [InspectionTaskStatus.PENDING]: 'warning',
  [InspectionTaskStatus.COMPLETED]: 'success',
} as const;

const statusLabels = {
  [InspectionTaskStatus.PENDING]: 'รอตรวจ',
  [InspectionTaskStatus.COMPLETED]: 'เสร็จสิ้น',
} as const;

interface InspectionViewProps {
  tasks: InspectionTask[];
  onRefresh: () => void;
  onInspect: (taskId: string) => void;
  onRemoveTask: (taskId: string) => void;
}

const InspectionView = observer(function InspectionView({
  tasks,
  onRefresh,
  onInspect,
}: InspectionViewProps) {
  // Only show pending tasks (completed tasks are auto-removed)
  const filteredTasks = tasks.filter(task => task.status === InspectionTaskStatus.PENDING);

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
          mb: { xs: 3, md: 4 },
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'flex-end' },
          flexWrap: 'wrap',
          gap: { xs: 1.25, md: 2 },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="h4"
            component="h1"
            gutterBottom
            sx={{
              fontWeight: 'bold',
              color: 'text.primary',
              mb: { xs: 0.75, md: 1 },
              fontSize: { xs: '1.625rem', md: '2.125rem' },
            }}
          >
          ตรวจห้อง
        </Typography>
          <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
          รายการห้องที่รอตรวจสอบจาก Front Desk
        </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => {
            onRefresh();
          }}
          sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
        >
          รีเฟรช
        </Button>
      </Box>

      {/* Main Content Card */}
      <Card
        sx={{
          mb: 3,
          borderRadius: 2,
          boxShadow: 'none',
          border: 'none',
          bgcolor: 'background.paper'
        }}
      >
        <CardContent sx={{ p: { xs: 1.25, md: 2.5 } }}>
          {/* Results Info */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25, flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="subtitle1" color="text.secondary" sx={{ fontSize: '0.95rem' }}>
              แสดงผล {filteredTasks.length} งาน
            </Typography>
          </Box>

          <Divider sx={{ my: 1 }} />

          {/* Tasks Grid */}
          {filteredTasks.length > 0 ? (
            <Grid container spacing={{ xs: 1.25, md: 1.5 }}>
              {filteredTasks.map((task) => (
                <Grid size={{ xs: 12, md: 6, lg: 4 }} key={task.id}>
                  <Card
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      borderRadius: 2,
                      boxShadow: 'none',
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: 'background.paper',
                      '&:hover': {
                        bgcolor: (theme) =>
                          theme.palette.mode === 'dark'
                            ? 'rgba(255, 255, 255, 0.05)'
                            : '#FAFBFD',
                      },
                      transition: 'all 0.2s',
                    }}
                  >
                    <CardContent sx={{ p: { xs: 1.5, sm: 2 }, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                      {/* Header */}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                        <Box sx={{ display: 'flex', gap: 1.5 }}>
                          <Box sx={{ color: 'primary.main', mt: 0.25 }}>
                            <RoomIcon />
                          </Box>
                          <Box>
                            <Typography variant="h6" fontWeight="bold" sx={{ mb: 0.25 }}>
                              ห้อง {task.room.number}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              ตรวจห้อง
                            </Typography>
                          </Box>
                        </Box>
                        <Chip
                          label={statusLabels[task.status]}
                          color={statusColors[task.status]}
                          size="small"
                        />
                      </Box>

                      {/* Details */}
                      <Box sx={{ mb: 1.5, flexGrow: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                          <PersonIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                          <Typography variant="caption" color="text.secondary">
                            แขก:
                          </Typography>
                          <Typography variant="caption" fontWeight="600">
                            {task.guestName}
                          </Typography>
                        </Box>

                        {task.inspectedBy && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <PersonIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                            <Typography variant="caption" color="text.secondary">
                              ผู้ตรวจ:
                            </Typography>
                            <Typography variant="caption" fontWeight="600">
                              {task.inspectedBy}
                            </Typography>
                          </Box>
                        )}

                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                          {task.createdAt ? new Date(task.createdAt).toLocaleString('th-TH') : '-'}
                        </Typography>
                      </Box>

                      {/* Actions */}
                      <Box sx={{ display: 'flex', gap: 1, mt: 'auto' }}>
                        {task.status === InspectionTaskStatus.PENDING && (
                          <Button
                            variant="contained"
                            size="small"
                            fullWidth
                            startIcon={<StartIcon />}
                            onClick={() => onInspect(task.id)}
                          >
                            เริ่มตรวจ
                          </Button>
                        )}
                        {task.status === InspectionTaskStatus.COMPLETED && (
                          <Box sx={{ textAlign: 'center', width: '100%', py: 0.5 }}>
                            <Typography variant="caption" color="success.main" fontWeight="600">
                              ✓ ตรวจเสร็จแล้ว
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Box sx={{
              textAlign: 'center',
              py: { xs: 8, md: 12 },
              px: { xs: 1.5, md: 2 },
              bgcolor: 'background.paper',
              borderRadius: 2,
              border: 'none'
            }}>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                ไม่มีรายการตรวจห้อง
              </Typography>
              <Typography variant="body2" color="text.secondary">
                รอ Front Desk ส่งห้องมาตรวจ
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
});

export default InspectionView;
