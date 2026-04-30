import React, { useState, useEffect } from 'react';
import {
    Box,
    Card,
    CardContent,
    Typography,
    TextField,
    Button,
    Grid2,
    Alert,
    Divider,
    Avatar,
    Stack,
} from '@mui/material';
import {
    Person as PersonIcon,
    Email as EmailIcon,
    Phone as PhoneIcon,
    Lock as LockIcon,
    Save as SaveIcon,
} from '@mui/icons-material';
import { observer } from 'mobx-react-lite';
import { useSnackbar } from 'notistack';
import authService from '@/features/auth/Services/authService';
import { usersService } from '@/features/Settings/Services/usersService';
import type { UpdateUserDto, ChangePasswordDto } from '@hms/shared';

const ProfilePage: React.FC = observer(() => {
    const { enqueueSnackbar } = useSnackbar();
    const currentUser = authService.user;
    const useCentralAuth = ['1', 'true', 'yes', 'on'].includes(
        String(import.meta.env.VITE_USE_CENTRAL_AUTH ?? '').trim().toLowerCase(),
    );
    const delegatedCentralAuth =
        useCentralAuth &&
        String(import.meta.env.VITE_CENTRAL_AUTH_FLOW ?? 'delegated')
            .trim()
            .toLowerCase() !== 'local-first';
    const centralManagedProfile =
        delegatedCentralAuth && Boolean(currentUser?.externalUserId);

    const [loading, setLoading] = useState(false);
    const [profileData, setProfileData] = useState<UpdateUserDto>({
        name: '',
        email: '',
        phone: '',
    });

    const [passwordData, setPasswordData] = useState<ChangePasswordDto>({
        oldPassword: '',
        newPassword: '',
        confirmPassword: '',
    });

    const [errors, setErrors] = useState({
        profile: '',
        password: '',
    });

    useEffect(() => {
        if (currentUser) {
            setProfileData({
                name: currentUser.name,
                email: currentUser.email,
                phone: currentUser.phone || '',
            });
        }
    }, [currentUser]);

    const handleUpdateProfile = async () => {
        if (!currentUser) return;

        setErrors({ ...errors, profile: '' });

        if (!centralManagedProfile && (!profileData.name || !profileData.email)) {
            setErrors({ ...errors, profile: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!centralManagedProfile && !emailRegex.test(profileData.email ?? '')) {
            setErrors({ ...errors, profile: 'รูปแบบอีเมลไม่ถูกต้อง' });
            return;
        }

        try {
            setLoading(true);
            const payload = centralManagedProfile
                ? { phone: profileData.phone }
                : profileData;
            await usersService.update(currentUser.id, payload);

            // Update auth service user data
            const updatedUser = { ...currentUser, ...payload };
            authService.user = updatedUser;

            enqueueSnackbar('บันทึกข้อมูลโปรไฟล์สำเร็จ', { variant: 'success' });
        } catch (error: unknown) {
            console.error('Failed to update profile:', error);
            const errorMessage = error && typeof error === 'object' && 'response' in error
                ? (error as { response?: { data?: { message?: string; }; }; }).response?.data?.message
                : undefined;
            setErrors({ ...errors, profile: errorMessage || 'ไม่สามารถบันทึกข้อมูลได้' });
        } finally {
            setLoading(false);
        }
    };

    const handleChangePassword = async () => {
        if (!currentUser) return;

        setErrors({ ...errors, password: '' });

        // Validate
        if (!passwordData.oldPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
            setErrors({ ...errors, password: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
            return;
        }

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setErrors({ ...errors, password: 'รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน' });
            return;
        }

        if (passwordData.newPassword.length < 6) {
            setErrors({ ...errors, password: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
            return;
        }

        try {
            setLoading(true);
            await usersService.changePassword(currentUser.id, passwordData);

            // Clear password fields
            setPasswordData({
                oldPassword: '',
                newPassword: '',
                confirmPassword: '',
            });

            enqueueSnackbar('เปลี่ยนรหัสผ่านสำเร็จ', { variant: 'success' });
        } catch (error: unknown) {
            console.error('Failed to change password:', error);
            const errorMessage = error && typeof error === 'object' && 'response' in error
                ? (error as { response?: { data?: { message?: string; }; }; }).response?.data?.message
                : undefined;
            setErrors({ ...errors, password: errorMessage || 'ไม่สามารถเปลี่ยนรหัสผ่านได้' });
        } finally {
            setLoading(false);
        }
    };

    if (!currentUser) {
        return (
            <Box sx={{ p: 3 }}>
                <Alert severity="error">ไม่พบข้อมูลผู้ใช้</Alert>
            </Box>
        );
    }

    return (
        <Box sx={{ p: 3, maxWidth: 800, mx: 'auto' }}>
            {/* Header */}
            <Box sx={{ mb: 4, textAlign: 'center' }}>
                <Avatar
                    sx={{
                        width: 100,
                        height: 100,
                        mx: 'auto',
                        mb: 2,
                        bgcolor: 'primary.main',
                        fontSize: '2.5rem',
                    }}
                >
                    {currentUser.name.charAt(0).toUpperCase()}
                </Avatar>
                <Typography variant="h4" gutterBottom>
                    โปรไฟล์ของฉัน
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    จัดการข้อมูลส่วนตัวและความปลอดภัยของบัญชี
                </Typography>
            </Box>

            {/* Profile Information Card */}
            <Card sx={{ mb: 3 }}>
                <CardContent>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
                        <PersonIcon color="primary" />
                        <Typography variant="h6">ข้อมูลส่วนตัว</Typography>
                    </Stack>

                    {errors.profile && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {errors.profile}
                        </Alert>
                    )}
                    {centralManagedProfile && (
                        <Alert severity="info" sx={{ mb: 2 }}>
                            ชื่อ อีเมล และรหัสผ่านถูกจัดการจาก SaaS core. แก้ใน HMS ได้เฉพาะข้อมูล local เช่นเบอร์โทร.
                        </Alert>
                    )}

                    <Grid2 container spacing={3}>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="ชื่อ"
                                value={profileData.name}
                                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                                fullWidth
                                required
                                disabled={centralManagedProfile}
                                InputProps={{
                                    startAdornment: <PersonIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                                }}
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="อีเมล"
                                type="email"
                                value={profileData.email}
                                onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                                fullWidth
                                required
                                disabled={centralManagedProfile}
                                InputProps={{
                                    startAdornment: <EmailIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                                }}
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="เบอร์โทร"
                                value={profileData.phone}
                                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                                fullWidth
                                placeholder="0812345678"
                                InputProps={{
                                    startAdornment: <PhoneIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                                }}
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }}>
                            <Button
                                variant="contained"
                                startIcon={<SaveIcon />}
                                onClick={handleUpdateProfile}
                                disabled={loading}
                                fullWidth
                            >
                                บันทึกข้อมูลโปรไฟล์
                            </Button>
                        </Grid2>
                    </Grid2>
                </CardContent>
            </Card>

            {/* Change Password Card */}
            <Card>
                <CardContent>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
                        <LockIcon color="primary" />
                        <Typography variant="h6">เปลี่ยนรหัสผ่าน</Typography>
                    </Stack>

                    {errors.password && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {errors.password}
                        </Alert>
                    )}
                    {centralManagedProfile ? (
                        <Alert severity="info">
                            รหัสผ่านของบัญชีนี้ต้องเปลี่ยนที่ SaaS core / control plane.
                        </Alert>
                    ) : (
                    <Grid2 container spacing={3}>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="รหัสผ่านเดิม"
                                type="password"
                                value={passwordData.oldPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, oldPassword: e.target.value })}
                                fullWidth
                                required
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }}>
                            <Divider />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="รหัสผ่านใหม่"
                                type="password"
                                value={passwordData.newPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                fullWidth
                                required
                                helperText="ต้องมีอย่างน้อย 6 ตัวอักษร"
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="ยืนยันรหัสผ่านใหม่"
                                type="password"
                                value={passwordData.confirmPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                fullWidth
                                required
                            />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }}>
                            <Button
                                variant="contained"
                                color="warning"
                                startIcon={<LockIcon />}
                                onClick={handleChangePassword}
                                disabled={loading}
                                fullWidth
                            >
                                เปลี่ยนรหัสผ่าน
                            </Button>
                        </Grid2>
                    </Grid2>
                    )}
                </CardContent>
            </Card>
        </Box>
    );
});

export default ProfilePage;
