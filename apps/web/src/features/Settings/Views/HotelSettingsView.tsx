import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Button,
    Card,
    CardContent,
    TextField,
    Grid2,
    CircularProgress,
} from '@mui/material';
import { Save as SaveIcon } from '@mui/icons-material';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { th } from 'date-fns/locale';
import type { HotelResponseDto, UpdateHotelDto } from '@hms/shared';
import DialogConfirm from '@/components/DialogConfirm';
import { pageSubtitleSx } from '@/constants/pageTypography';

interface HotelSettingsViewProps {
    hotel: HotelResponseDto | null;
    onUpdate: (data: UpdateHotelDto) => Promise<HotelResponseDto>;
}

const HotelSettingsView: React.FC<HotelSettingsViewProps> = ({
    hotel,
    onUpdate,
}) => {
    const [saving, setSaving] = useState(false);
    const [openSaveConfirm, setOpenSaveConfirm] = useState(false);

    // Form state
    const [checkinTime, setCheckinTime] = useState<Date | null>(null);
    const [checkoutTime, setCheckoutTime] = useState<Date | null>(null);
    const [hourlyRoundingMinutes, setHourlyRoundingMinutes] = useState<string>('30');
    const [temporaryStay, setTemporaryStay] = useState<string>('3');
    const [roomManagementRefreshInterval, setRoomManagementRefreshInterval] = useState<string>('120');
    const [checkoutCountdownMinutes, setCheckoutCountdownMinutes] = useState<string>('60');
    const [name, setName] = useState<string | null>(null);
    const [address, setAddress] = useState<string | null>(null);

    useEffect(() => {
        if (hotel) {
            // Parse time strings to Date objects for TimePicker
            if (hotel.checkinTime) {
                const [hours, minutes] = hotel.checkinTime.split(':');
                const date = new Date();
                date.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                setCheckinTime(date);
            }

            if (hotel.checkoutTime) {
                const [hours, minutes] = hotel.checkoutTime.split(':');
                const date = new Date();
                date.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                setCheckoutTime(date);
            }

            setHourlyRoundingMinutes(hotel.hourlyRoundingMinutes?.toString() || '30');
            setTemporaryStay(hotel.temporaryStay?.toString() || '3');
            setRoomManagementRefreshInterval(hotel.roomManagementRefreshInterval?.toString() || '120');
            setCheckoutCountdownMinutes(hotel.checkoutCountdownMinutes?.toString() || '60');
            setName(hotel.name);
            setAddress(hotel.address);
        }
    }, [hotel]);

    const handleOpenSaveConfirm = () => {
        setOpenSaveConfirm(true);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            // Format times as HH:MM:SS
            const checkinTimeStr = checkinTime
                ? `${checkinTime.getHours().toString().padStart(2, '0')}:${checkinTime.getMinutes().toString().padStart(2, '0')}:00`
                : '14:00:00';

            const checkoutTimeStr = checkoutTime
                ? `${checkoutTime.getHours().toString().padStart(2, '0')}:${checkoutTime.getMinutes().toString().padStart(2, '0')}:00`
                : '12:00:00';

            const updateData: UpdateHotelDto = {
                checkinTime: checkinTimeStr,
                checkoutTime: checkoutTimeStr,
                hourlyRoundingMinutes: parseInt(hourlyRoundingMinutes) || 30,
                temporaryStay: parseInt(temporaryStay) || 3,
                roomManagementRefreshInterval: parseInt(roomManagementRefreshInterval) || 120,
                checkoutCountdownMinutes: parseInt(checkoutCountdownMinutes) || 60,
                name: name || undefined,
                address: address || undefined,
            };

            await onUpdate(updateData);
            setOpenSaveConfirm(false);
        } catch (error) {
            console.error('Failed to save hotel settings:', error);
            setOpenSaveConfirm(false);
        } finally {
            setSaving(false);
        }
    };

    if (!hotel) {
        return (
            <Box
                sx={{
                    width: '100%',
                    maxWidth: 'none',
                    p: { xs: 1, md: 2 },
                    bgcolor: 'background.default',
                    minHeight: '100vh',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                }}
            >
                <CircularProgress />
            </Box>
        );
    }

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
            <Box
                sx={{
                    width: '100%',
                    maxWidth: 'none',
                    p: { xs: 1, md: 2 },
                    bgcolor: 'background.default',
                    minHeight: '100vh',
                }}
            >
                <Box sx={{ mb: { xs: 3, md: 4 } }}>
                    <Typography
                        variant="h4"
                        component="h1"
                        gutterBottom
                        sx={{ fontWeight: 'bold', mb: { xs: 0.75, md: 1 } }}
                    >
                        ตั้งค่าโรงแรม
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        จัดการเวลาเช็คอิน เช็คเอาท์ และการปัดเศษเวลารายชั่วโมง
                    </Typography>
                </Box>

                <Card elevation={0} sx={{ border: 'none', borderRadius: 2, bgcolor: 'background.paper' }}>
                    <CardContent sx={{ p: { xs: 1, md: 2.5 } }}>
                    <Grid2 container spacing={{ xs: 2, md: 3 }}>

                        <Grid2 size={{ xs: 12, md: 12 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                                ชื่อโรงแรม
                            </Typography>
                            <TextField
                                fullWidth
                                label=""
                                value={name || ''}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="กรอกชื่อโรงแรม"
                                helperText="ชื่อที่ใช้แสดงในระบบ"
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12, md: 12 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                                ที่อยู่โรงแรม
                            </Typography>
                            <TextField
                                fullWidth
                                label=""
                                value={address || ''}
                                onChange={(e) => setAddress(e.target.value)}
                                placeholder="กรอกที่อยู่โรงแรม"
                                helperText="ที่อยู่ที่ใช้แสดงในระบบ"
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12, md: 6 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                                เวลาเช็คอินมาตรฐาน
                            </Typography>
                            <TimePicker
                                value={checkinTime}
                                onChange={(newValue) => setCheckinTime(newValue)}
                                ampm={false}
                                slotProps={{
                                    textField: {
                                        fullWidth: true,
                                        placeholder: '14:00',
                                        helperText: 'เวลาเช็คอินเริ่มต้นสำหรับแขก',
                                    },
                                }}
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12, md: 6 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                                เวลาเช็คเอาท์มาตรฐาน
                            </Typography>
                            <TimePicker
                                value={checkoutTime}
                                onChange={(newValue) => setCheckoutTime(newValue)}
                                ampm={false}
                                slotProps={{
                                    textField: {
                                        fullWidth: true,
                                        placeholder: '12:00',
                                        helperText: 'เวลาเช็คเอาท์สำหรับแขก',
                                    },
                                }}
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12, md: 6 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                                ระยะเวลาในการปัดเศษ (นาที)
                            </Typography>
                            <TextField
                                type="number"
                                value={hourlyRoundingMinutes}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === '' || /^\d+$/.test(value)) {
                                        setHourlyRoundingMinutes(value);
                                    }
                                }}
                                fullWidth
                                placeholder="30"
                                helperText="เวลาที่จะใช้ปัดเศษขึ้นสำหรับการเช่าชั่วคราว (เช่น 30 นาที หมายถึง 2.5 ชม. จะคิดเป็น 3 ชม.)"
                                inputProps={{
                                    min: 0,
                                    max: 60,
                                }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, md: 6 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                                เวลาเข้าพักชั่วคราว (ชั่วโมง)
                            </Typography>
                            <TextField
                                type="number"
                                value={temporaryStay}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === '' || /^\d+$/.test(value)) {
                                        setTemporaryStay(value);
                                    }
                                }}
                                fullWidth
                                placeholder="3"
                                helperText="ระยะเวลาสูงสุดที่อนุญาตให้เข้าพักชั่วคราว (เช่น 3 ชม.)"
                                inputProps={{
                                    min: 1,
                                    max: 24,
                                }}
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12, md: 6 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                                ระยะเวลาในการรีเฟรชหน้าจัดการห้องพัก (วินาที)
                            </Typography>
                            <TextField
                                type="number"
                                value={roomManagementRefreshInterval}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === '' || /^\d+$/.test(value)) {
                                        setRoomManagementRefreshInterval(value);
                                    }
                                }}
                                fullWidth
                                placeholder="120"
                                helperText="ระยะเวลาที่หน้าจัดการห้องพักจะอัปเดตข้อมูลอัตโนมัติ (เช่น 120 วินาที = 2 นาที)"
                                inputProps={{
                                    min: 30,
                                    max: 600,
                                }}
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12, md: 6 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                                แสดงนับถอยหลังก่อนเช็คเอาท์ (นาที)
                            </Typography>
                            <TextField
                                type="number"
                                value={checkoutCountdownMinutes}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === '' || /^\d+$/.test(value)) {
                                        setCheckoutCountdownMinutes(value);
                                    }
                                }}
                                fullWidth
                                placeholder="60"
                                helperText="จำนวนนาทีก่อนถึงเวลาเช็คเอาท์ที่จะเริ่มแสดงนับถอยหลัง (เช่น 60 นาที = 1 ชั่วโมง)"
                                inputProps={{
                                    min: 15,
                                    max: 180,
                                }}
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }}>
                            <Box
                                sx={{
                                    mt: { xs: 2, md: 4 },
                                    display: 'flex',
                                    gap: 2,
                                    justifyContent: 'flex-end',
                                    flexDirection: { xs: 'column-reverse', sm: 'row' },
                                    alignItems: { xs: 'stretch', sm: 'center' },
                                }}
                            >
                                <Button
                                    variant="contained"
                                    startIcon={<SaveIcon />}
                                    onClick={handleOpenSaveConfirm}
                                    disabled={saving}
                                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                                >
                                    {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                                </Button>
                            </Box>
                        </Grid2>
                    </Grid2>
                    </CardContent>
                </Card>

                {/* {hotel && (
                    <Card elevation={0} sx={{ border: 'none', borderRadius: 2, bgcolor: 'background.paper', mt: 3 }}>
                        <CardContent sx={{ p: { xs: 1, md: 2.5 } }}>
                        <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 'bold', color: 'text.secondary' }}>
                            ข้อมูลโรงแรม
                        </Typography>
                        <Grid2 container spacing={2}>
                            <Grid2 size={{ xs: 12, sm: 6 }}>
                                <Typography variant="body2" color="text.secondary">
                                    รหัสโรงแรม
                                </Typography>
                                <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                                    {hotel.code}
                                </Typography>
                            </Grid2>
                            <Grid2 size={{ xs: 12, sm: 6 }}>
                                <Typography variant="body2" color="text.secondary">
                                    ชื่อโรงแรม
                                </Typography>
                                <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                                    {hotel.name}
                                </Typography>
                            </Grid2>
                            <Grid2 size={{ xs: 12 }}>
                                <Typography variant="body2" color="text.secondary">
                                    ที่อยู่
                                </Typography>
                                <Typography variant="body1">
                                    {hotel.address}
                                </Typography>
                            </Grid2>
                        </Grid2>
                        </CardContent>
                    </Card>
                )} */}

                {/* Save Confirmation Dialog */}
                <DialogConfirm
                    open={openSaveConfirm}
                    action="edit"
                    title="บันทึกการตั้งค่า"
                    message="คุณต้องการบันทึกการตั้งค่าโรงแรมหรือไม่?"
                    onClose={() => setOpenSaveConfirm(false)}
                    onSubmit={handleSave}
                />
            </Box>
        </LocalizationProvider>
    );
};

export default HotelSettingsView;
