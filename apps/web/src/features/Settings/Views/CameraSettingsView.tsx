import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Button,
    Card,
    CardContent,
    TextField,
    Grid2,
    InputAdornment,
    IconButton,
    Switch,
    FormControlLabel,
    Tabs,
    Tab,
} from '@mui/material';
import { Save as SaveIcon, Visibility, VisibilityOff } from '@mui/icons-material';
import { CameraType } from '@hms/shared';
import type { CameraConfigResponseDto, UpsertCameraConfigDto } from '@hms/shared';
import DialogConfirm from '@/components/DialogConfirm';
import { pageSubtitleSx } from '@/constants/pageTypography';

// ── Per-camera form state ────────────────────────────────────────────────────

interface CameraFormState {
    isActive: boolean;
    cameraIp: string;
    cameraUsername: string;
    cameraPassword: string;
    cameraStreamPath: string;
    cameraSnapshotPath: string;
    showPassword: boolean;
}

const defaultForm = (): CameraFormState => ({
    isActive: false,
    cameraIp: '',
    cameraUsername: '',
    cameraPassword: '',
    cameraStreamPath: '',
    cameraSnapshotPath: '',
    showPassword: false,
});

function configToForm(config: CameraConfigResponseDto | null): CameraFormState {
    if (!config) return defaultForm();
    return {
        isActive: config.isActive,
        cameraIp: config.cameraIp ?? '',
        cameraUsername: config.cameraUsername ?? '',
        cameraPassword: config.cameraPassword ?? '',
        cameraStreamPath: config.cameraStreamPath ?? '',
        cameraSnapshotPath: config.cameraSnapshotPath ?? '',
        showPassword: false,
    };
}

// ── Sub-component: single camera form ───────────────────────────────────────

interface CameraPanelProps {
    title: string;
    description?: string;
    config: CameraConfigResponseDto | null;
    cameraType: CameraType;
    onSave: (type: CameraType, data: Omit<UpsertCameraConfigDto, 'cameraType'>) => Promise<void>;
}

const CameraPanel: React.FC<CameraPanelProps> = ({ title, description, config, cameraType, onSave }) => {
    const [form, setForm] = useState<CameraFormState>(defaultForm);
    const [saving, setSaving] = useState(false);
    const [openConfirm, setOpenConfirm] = useState(false);

    useEffect(() => {
        setForm(configToForm(config));
    }, [config]);

    const set = <K extends keyof CameraFormState>(key: K, value: CameraFormState[K]) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    const buildRtspPreview = (path: string) => {
        if (!form.cameraIp || !path) return '';
        const auth = form.cameraUsername
            ? `${form.cameraUsername}:${form.cameraPassword ? '••••••••' : ''}@`
            : '';
        return `rtsp://${auth}${form.cameraIp}${path}`;
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await onSave(cameraType, {
                isActive: form.isActive,
                cameraIp: form.cameraIp || undefined,
                cameraUsername: form.cameraUsername || undefined,
                cameraPassword: form.cameraPassword || undefined,
                cameraStreamPath: form.cameraStreamPath || undefined,
                cameraSnapshotPath: form.cameraSnapshotPath || undefined,
            });
            setOpenConfirm(false);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Card elevation={0} sx={{ border: 'none', borderRadius: 2, bgcolor: 'background.paper', mb: 3 }}>
            <CardContent sx={{ p: { xs: 1, md: 2.5 } }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                    {title}
                </Typography>
                {description ? (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {description}
                    </Typography>
                ) : null}

                <Grid2 container spacing={{ xs: 2, md: 3 }}>
                    <Grid2 size={{ xs: 12 }}>
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={form.isActive}
                                    onChange={(e) => set('isActive', e.target.checked)}
                                    color="primary"
                                />
                            }
                            label={form.isActive ? 'เปิดใช้งานกล้อง' : 'ปิดใช้งานกล้อง'}
                        />
                    </Grid2>

                    <Grid2 size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="IP กล้อง"
                            value={form.cameraIp}
                            onChange={(e) => set('cameraIp', e.target.value)}
                            placeholder="เช่น 192.168.x.x"
                            inputProps={{ autoComplete: 'off' }}
                        />
                    </Grid2>

                    <Grid2 size={{ xs: 12, md: 3 }}>
                        <TextField
                            fullWidth
                            label="Username"
                            value={form.cameraUsername}
                            onChange={(e) => set('cameraUsername', e.target.value)}
                            inputProps={{ autoComplete: 'off' }}
                        />
                    </Grid2>

                    <Grid2 size={{ xs: 12, md: 3 }}>
                        <TextField
                            fullWidth
                            label="Password"
                            type={form.showPassword ? 'text' : 'password'}
                            value={form.cameraPassword}
                            onChange={(e) => set('cameraPassword', e.target.value)}
                            inputProps={{ autoComplete: 'new-password' }}
                            InputProps={{
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton
                                            onClick={() => set('showPassword', !form.showPassword)}
                                            edge="end"
                                            size="small"
                                        >
                                            {form.showPassword ? <VisibilityOff /> : <Visibility />}
                                        </IconButton>
                                    </InputAdornment>
                                ),
                            }}
                        />
                    </Grid2>

                    <Grid2 size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Path สำหรับ Live Stream"
                            value={form.cameraStreamPath}
                            onChange={(e) => set('cameraStreamPath', e.target.value)}
                            placeholder="เช่น /live/stream"
                            helperText={buildRtspPreview(form.cameraStreamPath)}
                        />
                    </Grid2>

                    <Grid2 size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Path สำหรับภาพคุณภาพสูง (LPR)"
                            value={form.cameraSnapshotPath}
                            onChange={(e) => set('cameraSnapshotPath', e.target.value)}
                            placeholder="เช่น /live/stream"
                            helperText={buildRtspPreview(form.cameraSnapshotPath)}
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
                                onClick={() => setOpenConfirm(true)}
                                disabled={saving}
                                sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                            >
                                {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                            </Button>
                        </Box>
                    </Grid2>
                </Grid2>
            </CardContent>

            <DialogConfirm
                open={openConfirm}
                action="edit"
                title={`บันทึกการตั้งค่า${title}`}
                message="คุณต้องการบันทึกการตั้งค่านี้หรือไม่?"
                onClose={() => setOpenConfirm(false)}
                onSubmit={handleSave}
            />
        </Card>
    );
};

// ── Main view ────────────────────────────────────────────────────────────────

interface CameraSettingsViewProps {
    checkinConfig: CameraConfigResponseDto | null;
    checkoutConfig: CameraConfigResponseDto | null;
    onSave: (type: CameraType, data: Omit<UpsertCameraConfigDto, 'cameraType'>) => Promise<void>;
}

const CameraSettingsView: React.FC<CameraSettingsViewProps> = ({ checkinConfig, checkoutConfig, onSave }) => {
    const [currentTab, setCurrentTab] = useState(0);

    const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
        setCurrentTab(newValue);
    };

    return (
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
                    ตั้งค่ากล้อง IP
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                    กำหนด IP กล้อง, ข้อมูล Authentication และ RTSP path สำหรับแต่ละจุด
                </Typography>
            </Box>

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: { xs: 2, md: 3 } }}>
                <Tabs
                    value={currentTab}
                    onChange={handleTabChange}
                    sx={{
                        '& .MuiTab-root': {
                            textTransform: 'none',
                            minHeight: 48,
                            fontWeight: 600,
                        },
                    }}
                >
                    <Tab label="กล้องเช็คอิน" />
                    <Tab label="กล้องเช็คเอาท์" />
                </Tabs>
            </Box>

            {currentTab === 0 && (
                <CameraPanel
                    title="กล้องเช็คอิน"
                    config={checkinConfig}
                    cameraType={CameraType.CHECKIN}
                    onSave={onSave}
                />
            )}

            {currentTab === 1 && (
                <CameraPanel
                    title="กล้องเช็คเอาท์"
                    config={checkoutConfig}
                    cameraType={CameraType.CHECKOUT}
                    onSave={onSave}
                />
            )}
        </Box>
    );
};

export default CameraSettingsView;
