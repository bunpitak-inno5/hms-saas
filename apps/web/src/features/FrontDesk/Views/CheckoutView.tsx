import { observer } from 'mobx-react-lite';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Button,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Divider,
  IconButton,
  Stepper,
  Step,
  StepLabel,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useState, useEffect, useRef } from 'react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { th } from 'date-fns/locale';
import Grid from '@mui/material/Grid2';
import {
  Add as AddIcon,
  Refresh as RefreshIcon,
  Hotel as HotelIcon,
  ShoppingCart as ShoppingCartIcon,
  Warning as WarningIcon,
  Payment as PaymentIcon,
  Delete as DeleteIcon,
  Cancel as CancelIcon,
  CheckCircle as SuccessIcon,
  Close as CloseIcon,
  Print as PrintIcon,
  Edit as EditIcon,
  Save as SaveIcon,
} from '@mui/icons-material';
import type { CheckoutSession } from '@/stores/checkoutStore';
import { CheckoutSessionStatus } from '@/stores/checkoutStore';
import { tokenStorage } from '@/utils/tokenStorage';
import { AddressAutocomplete } from '@/components/common/AddressAutocomplete';
import { FormControlLabel, Checkbox } from '@mui/material';
import type { UpdateBillingInfoDto } from '@hms/shared';
import { pageSubtitleSx } from '@/constants/pageTypography';

const statusColors = {
  [CheckoutSessionStatus.PENDING_INSPECTION]: 'warning',
  [CheckoutSessionStatus.INSPECTING]: 'info',
  [CheckoutSessionStatus.READY_FOR_PAYMENT]: 'secondary',
  [CheckoutSessionStatus.COMPLETED]: 'success',
} as const;

const statusLabels = {
  [CheckoutSessionStatus.PENDING_INSPECTION]: 'รอส่งตรวจ',
  [CheckoutSessionStatus.INSPECTING]: 'กำลังตรวจ',
  [CheckoutSessionStatus.READY_FOR_PAYMENT]: 'พร้อมชำระ',
  [CheckoutSessionStatus.COMPLETED]: 'เสร็จสิ้น',
} as const;

// Stepper configuration
const steps = [
  { label: 'เลือกห้อง', description: 'เริ่มต้นเช็คเอาท์' },
  { label: 'ตรวจห้อง', description: 'รอผลการตรวจสอบ' },
  { label: 'ชำระเงิน', description: 'ชำระค่าใช้จ่าย' },
  { label: 'เสร็จสิ้น', description: 'เช็คเอาท์สำเร็จ' },
];

tokenStorage.getHotel();

function getActiveStep(status: CheckoutSessionStatus): number {
  switch (status) {
    case CheckoutSessionStatus.PENDING_INSPECTION:
      return 0;
    case CheckoutSessionStatus.INSPECTING:
      return 1;
    case CheckoutSessionStatus.READY_FOR_PAYMENT:
      return 2;
    case CheckoutSessionStatus.COMPLETED:
      return 3;
    default:
      return 0;
  }
}

const CheckoutDateEditor = ({
  initialDate,
  minDate,
  onUpdate,
  disabled
}: {
  initialDate: Date | string;
  minDate?: Date | string;
  onUpdate: (date: Date) => void;
  disabled?: boolean;
}) => {
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date(initialDate));
  const selectedDateRef = useRef<Date | null>(new Date(initialDate));
  const lastCommittedDateRef = useRef<Date | null>(new Date(initialDate));

  useEffect(() => {
    const date = new Date(initialDate);
    setSelectedDate(date);
    selectedDateRef.current = date;
    lastCommittedDateRef.current = date;
  }, [initialDate]);

  const updateDate = (newDate: Date | null) => {
    if (!newDate || isNaN(newDate.getTime())) return;

    // Preserve time from current selectedDate
    const current = selectedDateRef.current || new Date();
    const updated = new Date(newDate);
    updated.setHours(current.getHours(), current.getMinutes(), 0, 0);

    setSelectedDate(updated);
    selectedDateRef.current = updated;
  };

  const updateTime = (newTime: Date | null) => {
    if (!newTime || isNaN(newTime.getTime())) return;

    // Preserve date from current selectedDate
    const current = selectedDateRef.current || new Date();
    const updated = new Date(current);
    updated.setHours(newTime.getHours(), newTime.getMinutes(), 0, 0);

    setSelectedDate(updated);
    selectedDateRef.current = updated;
  };

  const handleCommit = () => {
    let current = selectedDateRef.current;
    if (current && !isNaN(current.getTime())) {
      // Check minDate
      if (minDate) {
        const min = new Date(minDate);
        // Compare minutes to avoid seconds/ms issues causing unexpected reverts
        const currentMinutes = Math.floor(current.getTime() / 60000);
        const minMinutes = Math.floor(min.getTime() / 60000);

        if (currentMinutes < minMinutes) {
          // Clamp to minDate instead of reverting to initialDate
          // This provides better UX when changing date to a day where current time would be invalid
          const clamped = new Date(min);
          clamped.setSeconds(0, 0);

          setSelectedDate(clamped);
          selectedDateRef.current = clamped;
          current = clamped;
        }
      }

      // Compare up to minutes to avoid unnecessary updates due to seconds/ms
      const selectedTime = Math.floor(current.getTime() / 60000);
      const lastCommittedTime = lastCommittedDateRef.current
        ? Math.floor(lastCommittedDateRef.current.getTime() / 60000)
        : -1;
      const initialTime = Math.floor(new Date(initialDate).getTime() / 60000);

      // Only update if changed from last commit AND changed from initial
      if (selectedTime !== lastCommittedTime && selectedTime !== initialTime) {
        lastCommittedDateRef.current = current;
        onUpdate(current);
      }
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
      <Stack direction="row" spacing={1} alignItems="center">
        <DatePicker
          value={selectedDate}
          onChange={updateDate}
          onAccept={handleCommit}
          disabled={disabled}
          minDate={minDate ? new Date(minDate) : undefined}
          slotProps={{
            textField: {
              size: 'small',
              sx: { width: 160 },
              onBlur: handleCommit,
              onKeyDown: (e) => {
                if (e.key === 'Enter') {
                  (e.target as HTMLElement).blur();
                  handleCommit();
                }
              }
            }
          }}
          format="dd/MM/yyyy"
        />
        <TimePicker
          value={selectedDate}
          onChange={updateTime}
          onAccept={handleCommit}
          disabled={disabled}
          ampm={false}
          slotProps={{
            textField: {
              size: 'small',
              sx: { width: 110 },
              onBlur: handleCommit,
              onKeyDown: (e) => {
                if (e.key === 'Enter') {
                  (e.target as HTMLElement).blur();
                  handleCommit();
                }
              }
            }
          }}
        />
      </Stack>
    </LocalizationProvider>
  );
};

interface CheckoutViewProps {
  sessions: CheckoutSession[];
  activeSession: CheckoutSession | null;
  activeSessionId: string | null;
  onTabChange: (sessionId: string) => void;
  onAddCheckout: () => void;
  onRefresh: () => void;
  onSendInspection: (sessionId: string) => void;
  onOpenPayment: (sessionId: string) => void;
  onCancelCheckout: (sessionId: string) => void;
  onRemoveCharge: (sessionId: string, chargeId: string) => void;
  onAddCharge: (sessionId: string) => void;
  onCloseCompleted: (sessionId: string) => void;
  onOpenReceipt: (sessionId: string) => void;
  onUpdateCheckoutDate: (sessionId: string, newDate: Date) => void;
  onUpdateDiscount: (sessionId: string, discount: number) => void;
  onCompleteCheckout: (sessionId: string) => void;
  onUpdateBillingInfo?: (sessionId: string, data: UpdateBillingInfoDto) => Promise<void>;
}

const DiscountEditor = ({
  initialValue,
  onUpdate,
  disabled
}: {
  initialValue: number;
  onUpdate: (value: number) => void;
  disabled?: boolean;
}) => {
  const [value, setValue] = useState(initialValue.toString());
  const lastCommittedValueRef = useRef(initialValue);

  useEffect(() => {
    setValue(initialValue.toString());
    lastCommittedValueRef.current = initialValue;
  }, [initialValue]);

  const handleCommit = () => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0) {
      if (numValue !== lastCommittedValueRef.current) {
        lastCommittedValueRef.current = numValue;
        onUpdate(numValue);
      }
    } else {
      // Reset to last valid value
      setValue(lastCommittedValueRef.current.toString());
    }
  };

  return (
    <TextField
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={handleCommit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          (e.target as HTMLElement).blur();
        }
      }}
      disabled={disabled}
      size="small"
      inputProps={{
        style: { textAlign: 'right' },
        min: 0,
        step: 10
      }}
      sx={{ width: 100 }}
      InputProps={{
        startAdornment: <Typography variant="caption" sx={{ mr: 0.5 }}>฿</Typography>
      }}
    />
  );
};

const GuestInfoSection = observer(({
  session,
  onUpdateCheckoutDate,
  onUpdateBillingInfo
}: {
  session: CheckoutSession;
  onUpdateCheckoutDate: (date: Date) => void;
  onUpdateBillingInfo?: (data: UpdateBillingInfoDto) => Promise<void>;
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    guestName: session.guestName,
    guestPhone: session.guestPhone || '',
    guestCitizenId: session.guestCitizenId || '',
    companyName: session.companyName || '',
    taxId: session.taxId || '',
    address: session.address || '',
    subDistrict: session.subDistrict || '',
    district: session.district || '',
    province: session.province || '',
    zipCode: session.zipCode || '',
    isTaxInvoiceRequired: session.isTaxInvoiceRequired || false,
  });

  useEffect(() => {
    setFormData({
      guestName: session.guestName,
      guestPhone: session.guestPhone || '',
      guestCitizenId: session.guestCitizenId || '',
      companyName: session.companyName || '',
      taxId: session.taxId || '',
      address: session.address || '',
      subDistrict: session.subDistrict || '',
      district: session.district || '',
      province: session.province || '',
      zipCode: session.zipCode || '',
      isTaxInvoiceRequired: session.isTaxInvoiceRequired || false,
    });
  }, [session]);

  const handleSave = async () => {
    try {
      if (onUpdateBillingInfo) {
        await onUpdateBillingInfo(formData);
      }
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update billing info:', error);
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.25, md: 2.5 },
        bgcolor: 'background.paper',
        borderRadius: 2,
        border: 'none',
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          ข้อมูลแขก
        </Typography>
        {!isEditing && (
          <IconButton size="small" onClick={() => setIsEditing(true)}>
            <EditIcon fontSize="small" />
          </IconButton>
        )}
      </Stack>

      {isEditing ? (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              label="ชื่อผู้เข้าพัก"
              value={formData.guestName}
              onChange={(e) => setFormData({ ...formData, guestName: e.target.value })}
              size="small"
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              label="เบอร์โทรศัพท์"
              value={formData.guestPhone}
              onChange={(e) => setFormData({ ...formData, guestPhone: e.target.value })}
              size="small"
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              label="เลขบัตรประชาชน"
              value={formData.guestCitizenId}
              onChange={(e) => setFormData({ ...formData, guestCitizenId: e.target.value })}
              size="small"
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.isTaxInvoiceRequired}
                  onChange={(e) => setFormData({ ...formData, isTaxInvoiceRequired: e.target.checked })}
                />
              }
              label="ต้องการใบกำกับภาษี"
            />
          </Grid>
          {formData.isTaxInvoiceRequired && (
            <>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="ชื่อบริษัท"
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  size="small"
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="เลขประจำตัวผู้เสียภาษี"
                  value={formData.taxId}
                  onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                  size="small"
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <AddressAutocomplete
                  value={formData.address}
                  subDistrict={formData.subDistrict}
                  district={formData.district}
                  province={formData.province}
                  zipCode={formData.zipCode}
                  onChange={(val) => setFormData({
                    ...formData,
                    address: val.address || '',
                    subDistrict: val.subDistrict,
                    district: val.district,
                    province: val.province,
                    zipCode: val.zipCode ? String(val.zipCode) : ''
                  })}
                  label="ที่อยู่"
                />
              </Grid>
            </>
          )}
          <Grid size={{ xs: 12 }}>
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button size="small" onClick={() => setIsEditing(false)}>ยกเลิก</Button>
              <Button size="small" variant="contained" onClick={handleSave} startIcon={<SaveIcon />}>บันทึก</Button>
            </Stack>
          </Grid>
        </Grid>
      ) : (
        <Stack spacing={2}>
          <Box>
            <Typography variant="caption" color="text.secondary">
              ชื่อแขก
            </Typography>
            <Typography variant="body1" fontWeight={500}>
              {session.guestName}
            </Typography>
          </Box>

          {session.guestPhone && (
            <Box>
              <Typography variant="caption" color="text.secondary">
                เบอร์โทร
              </Typography>
              <Typography variant="body2">
                {session.guestPhone}
              </Typography>
            </Box>
          )}

          {session.guestCitizenId && (
            <Box>
              <Typography variant="caption" color="text.secondary">
                เลขบัตรประชาชน
              </Typography>
              <Typography variant="body2">
                {session.guestCitizenId}
              </Typography>
            </Box>
          )}

          <Box>
            <Typography variant="caption" color="text.secondary">
              ห้อง
            </Typography>
            <Typography variant="body1" fontWeight={500}>
              {session.room.number}
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" color="text.secondary">
              วันเช็คอิน
            </Typography>
            <Typography variant="body2">
              {new Date(session.checkInDate).toLocaleString('th-TH', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" color="text.secondary">
              วันเช็คเอาท์
            </Typography>
            <Box sx={{ mt: 0.5 }}>
              <CheckoutDateEditor
                initialDate={session.checkOutDate}
                minDate={session.checkInDate}
                onUpdate={onUpdateCheckoutDate}
              />
            </Box>
          </Box>

          {session.isTaxInvoiceRequired && (
            <>
              <Divider />
              <Box>
                <Typography variant="subtitle2" color="success.main" gutterBottom>
                  ข้อมูลใบกำกับภาษี
                </Typography>
                <Typography variant="body2"><b>บริษัท:</b> {session.companyName || '-'}</Typography>
                <Typography variant="body2"><b>เลขผู้เสียภาษี:</b> {session.taxId || '-'}</Typography>
                <Typography variant="body2">
                  <b>ที่อยู่:</b> {[
                    session.address,
                    session.subDistrict,
                    session.district,
                    session.province,
                    session.zipCode
                  ].filter(Boolean).join(' ') || '-'}
                </Typography>
              </Box>
            </>
          )}
        </Stack>
      )}
    </Paper>
  );
});

const CheckoutView = observer(function CheckoutView({
  sessions,
  activeSession,
  activeSessionId,
  onTabChange,
  onAddCheckout,
  onRefresh,
  onSendInspection,
  onOpenPayment,
  onCancelCheckout,
  onRemoveCharge,
  onAddCharge,
  onCloseCompleted,
  onOpenReceipt,
  onUpdateCheckoutDate,
  onUpdateDiscount,
  onCompleteCheckout,
  onUpdateBillingInfo,
}: CheckoutViewProps) {
  const theme = useTheme();
  const isNarrowScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [confirmSessionId, setConfirmSessionId] = useState<string | null>(null);

  const handleCheckoutClick = (sessionId: string) => {
    setConfirmSessionId(sessionId);
    setConfirmDialogOpen(true);
  };

  const handleConfirmCheckout = () => {
    if (confirmSessionId) {
      onCompleteCheckout(confirmSessionId);
      setConfirmDialogOpen(false);
      setConfirmSessionId(null);
    }
  };

  const handleCloseConfirmDialog = () => {
    setConfirmDialogOpen(false);
    setConfirmSessionId(null);
  };

  const [deleteChargeDialogOpen, setDeleteChargeDialogOpen] = useState(false);
  const [deleteChargeInfo, setDeleteChargeInfo] = useState<{
    sessionId: string;
    chargeId: string;
    description?: string;
  } | null>(null);

  const handleRequestDeleteCharge = (
    sessionId: string,
    charge: { id: string; description?: string }
  ) => {
    setDeleteChargeInfo({
      sessionId,
      chargeId: charge.id,
      description: charge.description,
    });
    setDeleteChargeDialogOpen(true);
  };

  const handleCloseDeleteChargeDialog = () => {
    setDeleteChargeDialogOpen(false);
    setDeleteChargeInfo(null);
  };

  const handleConfirmDeleteCharge = () => {
    if (deleteChargeInfo) {
      onRemoveCharge(deleteChargeInfo.sessionId, deleteChargeInfo.chargeId);
    }
    handleCloseDeleteChargeDialog();
  };

  const getChargeIcon = (type: string) => {
    switch (type) {
      case 'room':
        return <HotelIcon fontSize="small" />;
      case 'minibar':
        return <ShoppingCartIcon fontSize="small" color="primary" />;
      case 'damage':
        return <WarningIcon fontSize="small" color="warning" />;
      case 'order':
        return <ShoppingCartIcon fontSize="small" color="primary" />;
      default:
        return <ShoppingCartIcon fontSize="small" />;
    }
  };

  return (
    <Box sx={{
      width: '100%',
      maxWidth: 'none',
      p: { xs: 1, md: 2 },
      bgcolor: 'background.default',
      minHeight: '100vh',
    }}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'flex-end' },
          flexWrap: 'wrap',
          gap: { xs: 1.25, md: 2 },
          mb: { xs: 3, md: 4 },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="h4"
            component="h1"
            sx={{
              fontWeight: 600,
              mb: { xs: 0.75, md: 1 },
              fontSize: { xs: '1.625rem', md: '2.125rem' },
            }}
          >
            เช็คเอาท์
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
            จัดการการเช็คเอาท์และชำระเงิน
          </Typography>
        </Box>
        <Stack
          direction="row"
          spacing={1.25}
          sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' }, width: { xs: '100%', sm: 'auto' } }}
        >
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onAddCheckout}
            sx={{ flex: { xs: 1, sm: 'unset' }, flexShrink: 0 }}
          >
            เพิ่มห้องเช็คเอาท์
          </Button>
          <IconButton aria-label="รีเฟรช" onClick={onRefresh} sx={{ border: '1px solid', borderColor: 'divider', flexShrink: 0 }}>
            <RefreshIcon />
          </IconButton>
        </Stack>
      </Box>

      {/* Content */}
      {sessions.length === 0 ? (
        <Box sx={{
          textAlign: 'center',
          py: { xs: 8, md: 12 },
          px: { xs: 1.5, md: 2 },
          bgcolor: 'background.paper',
          borderRadius: 2,
          border: '1px',
          borderColor: 'divider',
        }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            ไม่มีรายการเช็คเอาท์
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            เริ่มต้นโดยการเลือกห้องที่ต้องการเช็คเอาท์
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onAddCheckout}
            sx={{ borderRadius: 2 }}
          >
            เพิ่มห้องเช็คเอาท์
          </Button>
        </Box>
      ) : (
        <>
          {/* Tabs */}
          <Box sx={{
            borderBottom: 1,
            borderColor: 'divider',
            mb: { xs: 2, md: 3 },
          }}>
            <Tabs
              value={activeSessionId || false}
              onChange={(_, value) => onTabChange(value)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                '& .MuiTab-root': {
                  textTransform: 'none',
                  minHeight: 48,
                },
              }}
            >
              {sessions.map((session) => (
                <Tab
                  key={session.id}
                  value={session.id}
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="body2" fontWeight={500}>
                        ห้อง {session.room.number}
                      </Typography>
                      <Chip
                        size="small"
                        label={statusLabels[session.status]}
                        color={statusColors[session.status]}
                      />
                    </Box>
                  }
                  sx={{ textTransform: 'none' }}
                />
              ))}
            </Tabs>
          </Box>

          {/* Active Session Content */}
          {activeSession && (
            <>
              {/* Stepper */}
              <Box sx={{
                mb: { xs: 2, md: 4 },
                py: { xs: 2, md: 3 },
                px: { xs: 1, md: 0 },
                bgcolor: 'background.paper',
                borderRadius: 2,
              }}>
                <Stepper activeStep={getActiveStep(activeSession.status)} alternativeLabel>
                  {steps.map((step) => (
                    <Step key={step.label}>
                      <StepLabel
                        optional={
                          isNarrowScreen ? null : (
                            <Typography variant="caption">{step.description}</Typography>
                          )
                        }
                      >
                        {step.label}
                      </StepLabel>
                    </Step>
                  ))}
                </Stepper>
              </Box>

              {/* Success Screen for COMPLETED status */}
              {activeSession.status === CheckoutSessionStatus.COMPLETED ? (
                <Paper
                  elevation={0}
                  sx={{
                    textAlign: 'center',
                    py: { xs: 2, md: 3 },
                    px: { xs: 1.5, md: 3 },
                    bgcolor: 'background.paper',
                    borderRadius: 2,
                    border: 'none',
                  }}
                >
                  {/* Success Icon with animated circle background */}
                  <Box sx={{
                    position: 'relative',
                    display: 'inline-flex',
                    mb: 2
                  }}>
                    <Box sx={{
                      position: 'absolute',
                      width: 60,
                      height: 60,
                      borderRadius: '50%',
                      bgcolor: 'success.lighter',
                      opacity: 0.3,
                      animation: 'pulse 2s ease-in-out infinite',
                      '@keyframes pulse': {
                        '0%, 100%': {
                          transform: 'scale(1)',
                          opacity: 0.3,
                        },
                        '50%': {
                          transform: 'scale(1.1)',
                          opacity: 0.5,
                        },
                      },
                    }} />
                    <SuccessIcon sx={{
                      fontSize: 48,
                      color: 'success.main',
                      position: 'relative',
                      zIndex: 1
                    }} />
                  </Box>

                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    ชำระเงินสำเร็จ!
                  </Typography>

                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    ห้อง {activeSession.room.number} • {activeSession.guestName}
                  </Typography>

                  {/* Amount Display */}
                  <Box sx={{
                    display: 'inline-block',
                    px: 3,
                    py: 1.5,
                    bgcolor: (theme) => theme.palette.mode === 'dark'
                      ? 'rgba(46, 125, 50, 0.15)'
                      : 'success.lighter',
                    borderRadius: 2,
                    mb: 2
                  }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      ยอดชำระทั้งหมด
                    </Typography>
                    <Typography variant="h5" fontWeight={700} color="success.dark">
                      ฿{(activeSession.totalAmount - (activeSession.discount || 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Typography>
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  {/* Check-in/out dates */}
                  <Stack direction="row" spacing={2} justifyContent="center" sx={{ mb: 2 }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        เช็คอิน
                      </Typography>
                      <Typography variant="body2" fontWeight={500}>
                        {new Date(activeSession.checkInDate).toLocaleDateString('th-TH', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Typography>
                    </Box>
                    <Divider orientation="vertical" flexItem />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        เช็คเอาท์
                      </Typography>
                      <Typography variant="body2" fontWeight={500}>
                        {new Date(activeSession.checkOutDate).toLocaleDateString('th-TH', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={2} justifyContent="center" sx={{ mt: 1 }}>
                    <Button
                      variant="outlined"
                      startIcon={<PrintIcon />}
                      onClick={() => onOpenReceipt(activeSession.id)}
                      sx={{
                        borderRadius: 2,
                        px: 3,
                      }}
                    >
                      พิมพ์ใบเสร็จ
                    </Button>

                    <Button
                      variant="contained"
                      startIcon={<CloseIcon />}
                      onClick={() => onCloseCompleted(activeSession.id)}
                      sx={{
                        borderRadius: 2,
                        px: 3,
                      }}
                    >
                      ปิดรายการนี้
                    </Button>
                  </Stack>
                </Paper>
              ) : (
                // Normal checkout content
                <Grid container spacing={{ xs: 2, md: 3 }}>
                  {/* Left: Guest Info & Actions */}
                  <Grid size={{ xs: 12, md: 4 }}>
                    <GuestInfoSection
                      session={activeSession}
                      onUpdateCheckoutDate={(newDate) => onUpdateCheckoutDate(activeSession.id, newDate)}
                      onUpdateBillingInfo={onUpdateBillingInfo ? (data) => onUpdateBillingInfo(activeSession.id, data) : undefined}
                    />

                    <Paper
                      elevation={0}
                      sx={{
                        p: { xs: 1.25, md: 2.5 },
                        mt: { xs: 2, md: 3 },
                        bgcolor: 'background.paper',
                        borderRadius: 2,
                        border: 'none',
                      }}
                    >
                      {/* Action Buttons */}
                      <Stack spacing={1.5}>
                        {activeSession.status === CheckoutSessionStatus.PENDING_INSPECTION && (
                          <Button
                            fullWidth
                            variant="contained"
                            color="primary"
                            onClick={() => onSendInspection(activeSession.id)}
                            sx={{ borderRadius: 2 }}
                          >
                            ส่งตรวจห้อง
                          </Button>
                        )}

                        {activeSession.status === CheckoutSessionStatus.INSPECTING && (
                          <Button
                            fullWidth
                            variant="outlined"
                            disabled
                            sx={{ borderRadius: 2 }}
                          >
                            กำลังตรวจห้อง
                          </Button>
                        )}

                        {activeSession.status === CheckoutSessionStatus.READY_FOR_PAYMENT && (
                          <>
                            {/* ถ้ายังชำระไม่ครบ (ยอดรวม > มัดจำ + ชำระแล้ว) แสดงปุ่มชำระเงิน */}
                            {(activeSession.totalAmount > (activeSession.depositAmount + activeSession.paidAmount + activeSession.discount)) && (
                              <Button
                                fullWidth
                                variant="contained"
                                color="success"
                                startIcon={<PaymentIcon />}
                                onClick={() => onOpenPayment(activeSession.id)}
                                sx={{ borderRadius: 2 }}
                              >
                                ชำระเงิน
                              </Button>
                            )}

                            {/* ถ้าชำระครบแล้ว (ยอดรวม <= มัดจำ + ชำระแล้ว) แสดงปุ่มเช็คเอาท์ */}
                            {(activeSession.totalAmount <= (activeSession.depositAmount + activeSession.paidAmount + activeSession.discount)) && (

                              <>
                                <Alert severity="success" sx={{ mb: 1.5 }}>
                                  <Typography variant="body2" fontWeight={600}>
                                    {(activeSession.depositAmount + activeSession.paidAmount + activeSession.discount) > activeSession.totalAmount
                                      ? `ชำระเกิน/มัดจำเกิน - ต้องคืนเงิน ฿${((activeSession.depositAmount + activeSession.paidAmount + activeSession.discount) - activeSession.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                      : 'ชำระเงินครบแล้ว'
                                    }
                                  </Typography>
                                </Alert>
                                <Button
                                  fullWidth
                                  variant="contained"
                                  color="primary"
                                  onClick={() => handleCheckoutClick(activeSession.id)}
                                  sx={{ borderRadius: 2 }}
                                >
                                  เช็คเอาท์
                                </Button>
                              </>
                            )}
                          </>
                        )}

                        <Button
                          fullWidth
                          variant="outlined"
                          color="error"
                          startIcon={<CancelIcon />}
                          onClick={() => onCancelCheckout(activeSession.id)}
                          sx={{ borderRadius: 2 }}
                        >
                          ยกเลิกการเช็คเอาท์
                        </Button>
                      </Stack>
                    </Paper>
                  </Grid>

                  {/* Right: Charges Table */}
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Paper
                      elevation={0}
                      sx={{
                        bgcolor: 'background.paper',
                        borderRadius: 2,
                        overflow: 'hidden',
                        border: 'none'
                      }}
                    >
                      <Box sx={{ p: { xs: 1.25, md: 2.5 }, pb: { xs: 1, md: 2 } }}>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          รายการเรียกเก็บ
                        </Typography>
                      </Box>

                      <TableContainer sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                        <Table sx={{ minWidth: { xs: 720, md: 'unset' } }}>
                          <TableHead>
                            <TableRow>
                              <TableCell width={40} sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}></TableCell>
                              <TableCell sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}>รายการ</TableCell>
                              <TableCell align="center" width={100} sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}>จำนวน</TableCell>
                              <TableCell align="right" width={120} sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}>ราคา/หน่วย</TableCell>
                              <TableCell align="right" width={120} sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}>รวม</TableCell>
                              <TableCell align="center" width={60} sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}></TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {activeSession.charges.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                                  <Typography variant="body2" color="text.secondary">
                                    ยังไม่มีรายการเรียกเก็บ
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    รอการตรวจห้องเพื่อสร้างรายการ
                                  </Typography>
                                </TableCell>
                              </TableRow>
                            ) : (
                              <>
                                {activeSession.charges.map((charge) => (
                                  <TableRow key={charge.id} hover>
                                    <TableCell>
                                      {getChargeIcon(charge.type)}
                                    </TableCell>
                                    <TableCell>
                                      <Typography variant="body2" fontWeight={500}>
                                        {charge.description}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="center">
                                      <Typography variant="body2">
                                        {charge.quantity}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2">
                                        ฿{charge.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                      <Typography variant="body2" fontWeight={600}>
                                        ฿{charge.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="center">
                                      {charge.id !== 'charge-room' ? (
                                        <IconButton
                                          size="small"
                                          color="error"
                                          onClick={() => handleRequestDeleteCharge(activeSession.id, charge)}
                                          title="ลบรายการ"
                                        >
                                          <DeleteIcon fontSize="small" />
                                        </IconButton>
                                      ) : (
                                        <Typography variant="caption" color="text.disabled">
                                          -
                                        </Typography>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                ))}

                                {/* Divider before button */}
                                {activeSession.status !== CheckoutSessionStatus.INSPECTING && (
                                  <TableRow>
                                    <TableCell colSpan={6} sx={{ py: 1, borderBottom: 'none' }}>
                                      <Divider />
                                    </TableCell>
                                  </TableRow>
                                )}

                                {/* Add Charge Row */}
                                {activeSession.status !== CheckoutSessionStatus.INSPECTING && (
                                  <TableRow>
                                    <TableCell colSpan={6} sx={{ py: 1, borderBottom: 'none' }}>
                                      <Button
                                        variant="outlined"
                                        size="small"
                                        startIcon={<AddIcon />}
                                        onClick={() => onAddCharge(activeSession.id)}
                                        sx={{ borderRadius: 1.5, textTransform: 'none' }}
                                      >
                                        เพิ่มรายการเรียกเก็บ
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                )}

                                {/* Divider after button */}
                                {activeSession.status !== CheckoutSessionStatus.INSPECTING && (
                                  <TableRow>
                                    <TableCell colSpan={6} sx={{ py: 1, borderBottom: 'none' }}>
                                      <Divider />
                                    </TableCell>
                                  </TableRow>
                                )}

                                {/* Summary Rows */}
                                <TableRow>
                                  <TableCell colSpan={4} align="right">
                                    <Typography variant="body1" fontWeight={600}>
                                      รวมรายการเรียกเก็บ
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="right" colSpan={2}>
                                    <Typography variant="h6" fontWeight={700} color="primary">
                                      ฿{activeSession.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </Typography>
                                  </TableCell>
                                </TableRow>

                                <TableRow>
                                  <TableCell colSpan={4} align="right">
                                    <Typography variant="body2" color="text.secondary" sx={{ pt: 1 }}>
                                      ส่วนลด
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="right" colSpan={2}>
                                    <DiscountEditor
                                      initialValue={activeSession.discount || 0}
                                      onUpdate={(val) => onUpdateDiscount(activeSession.id, val)}
                                      disabled={activeSession.status === CheckoutSessionStatus.INSPECTING}
                                    />
                                  </TableCell>
                                </TableRow>

                                {activeSession.paidAmount > 0 && (
                                  <TableRow>
                                    <TableCell colSpan={4} align="right">
                                      <Typography variant="body2" color="text.secondary">
                                        ชำระแล้ว
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right" colSpan={2}>
                                      <Typography variant="body2" color="success.main" fontWeight={600}>
                                        ฿{activeSession.paidAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </Typography>
                                    </TableCell>
                                  </TableRow>
                                )}

                                {activeSession.depositAmount > 0 && (
                                  <TableRow>
                                    <TableCell colSpan={4} align="right">
                                      <Typography variant="body2" color="text.secondary">
                                        ค่ามัดจำ
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right" colSpan={2}>
                                      <Typography variant="body2" color="success.main" fontWeight={600}>
                                        -฿{activeSession.depositAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </Typography>
                                    </TableCell>
                                  </TableRow>
                                )}

                                {(activeSession.paidAmount > 0 || activeSession.depositAmount > 0 || (activeSession.discount || 0) > 0) && (
                                  <TableRow>
                                    <TableCell colSpan={4} align="right">
                                      <Typography variant="body1" fontWeight={600}>
                                        {(activeSession.totalAmount - (activeSession.discount || 0) - activeSession.depositAmount - activeSession.paidAmount) < 0 ? 'คืนเงินให้ลูกค้า' : 'คงเหลือ'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right" colSpan={2}>
                                      <Typography
                                        variant="h6"
                                        fontWeight={700}
                                        color={(activeSession.totalAmount - (activeSession.discount || 0) - activeSession.depositAmount - activeSession.paidAmount) < 0 ? 'success.main' : 'error.main'}
                                      >
                                        {(activeSession.totalAmount - (activeSession.discount || 0) - activeSession.depositAmount - activeSession.paidAmount) < 0 ? '+' : ''}฿{Math.abs(activeSession.totalAmount - (activeSession.discount || 0) - activeSession.depositAmount - activeSession.paidAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </Typography>
                                    </TableCell>
                                  </TableRow>
                                )}
                              </>
                            )}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>
                  </Grid>
                </Grid>
              )}
            </>
          )}
        </>
      )}

      {/* Confirmation Dialog */}
      <Dialog
        open={confirmDialogOpen}
        onClose={handleCloseConfirmDialog}
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
      >
        <DialogTitle id="alert-dialog-title">
          {"ยืนยันการเช็คเอาท์?"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="alert-dialog-description">
            คุณต้องการยืนยันการเช็คเอาท์สำหรับห้องนี้ใช่หรือไม่?
            การดำเนินการนี้จะปิดรายการเช็คเอาท์และไม่สามารถแก้ไขได้อีก
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseConfirmDialog} color="inherit">
            ยกเลิก
          </Button>
          <Button onClick={handleConfirmCheckout} variant="contained" color="primary" autoFocus>
            ยืนยัน
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Charge Confirmation Dialog */}
      <Dialog
        open={deleteChargeDialogOpen}
        onClose={handleCloseDeleteChargeDialog}
        aria-labelledby="delete-charge-dialog-title"
        aria-describedby="delete-charge-dialog-description"
      >
        <DialogTitle id="delete-charge-dialog-title">ยืนยันการลบรายการค่าใช้จ่าย?</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-charge-dialog-description">
            {deleteChargeInfo?.description ? (
              <>
                คุณต้องการลบรายการ: <b>{deleteChargeInfo.description}</b> ใช่หรือไม่?
              </>
            ) : (
              <>คุณต้องการลบรายการค่าใช้จ่ายนี้ใช่หรือไม่?</>
            )}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDeleteChargeDialog} color="inherit">
            ยกเลิก
          </Button>
          <Button onClick={handleConfirmDeleteCharge} variant="contained" color="primary" autoFocus>
            ลบ
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
});

export default CheckoutView;
