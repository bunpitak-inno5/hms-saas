import React, { useState, useCallback } from 'react';
import {
    Box,
    Typography,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Grid2,
    Chip,
    IconButton,
    MenuItem,
    Alert,
    InputAdornment,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    LockReset as LockResetIcon,
    Search as SearchIcon,
} from '@mui/icons-material';
import type { UserResponseDto, CreateUserDto, UpdateUserDto, ResetPasswordDto, UserPageOptionsDto, PageDto, PageOptionsDto } from '@hms/shared';
import { Role, UserStatus } from '@hms/shared';
import DialogConfirm from '@/components/DialogConfirm';
import { pageSubtitleSx } from '@/constants/pageTypography';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';

interface UsersViewProps {
    onRefresh: () => void;
    onFetchData: (params: Omit<UserPageOptionsDto, 'skip'> & Record<string, unknown>) => Promise<PageDto<UserResponseDto>>;
    onCreate: (data: CreateUserDto) => Promise<UserResponseDto>;
    onUpdate: (id: string, data: UpdateUserDto) => Promise<UserResponseDto>;
    onDelete: (id: string) => Promise<void>;
    onResetPassword: (id: string, data: ResetPasswordDto) => Promise<void>;
    refreshTrigger?: number;
    users: UserResponseDto[];
}

const UsersView: React.FC<UsersViewProps> = ({
    onRefresh,
    onFetchData,
    onCreate,
    onUpdate,
    onDelete,
    onResetPassword,
    refreshTrigger = 0,
}) => {
    const [openDialog, setOpenDialog] = useState(false);
    const [openSaveConfirm, setOpenSaveConfirm] = useState(false);
    const [editingUser, setEditingUser] = useState<UserResponseDto | null>(null);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [userToDelete, setUserToDelete] = useState<UserResponseDto | null>(null);

    // Password dialog
    const [openResetPasswordDialog, setOpenResetPasswordDialog] = useState(false);
    const [selectedUser, setSelectedUser] = useState<UserResponseDto | null>(null);

    const [formData, setFormData] = useState<CreateUserDto>({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        roleId: '',
        phone: '',
        status: 'active' as UserStatus,
    });

    const [updateFormData, setUpdateFormData] = useState<UpdateUserDto>({
        name: '',
        email: '',
        roleId: '',
        phone: '',
        status: 'active' as UserStatus,
    });

    const [resetPasswordData, setResetPasswordData] = useState<ResetPasswordDto>({
        newPassword: '',
        confirmPassword: '',
    });

    const [passwordError, setPasswordError] = useState('');
    const [emailError, setEmailError] = useState('');

    // Search state
    const [searchName, setSearchName] = useState('');
    const [searchEmail, setSearchEmail] = useState('');
    const [searchRole, setSearchRole] = useState('');

    // Active filters
    const [activeFilters, setActiveFilters] = useState({
        name: '',
        email: '',
        roleId: '',
    });

    const useCentralAuth = ['1', 'true', 'yes', 'on'].includes(
        String(import.meta.env.VITE_USE_CENTRAL_AUTH ?? '').trim().toLowerCase(),
    );
    const delegatedCentralAuth =
        useCentralAuth &&
        String(import.meta.env.VITE_CENTRAL_AUTH_FLOW ?? 'delegated')
            .trim()
            .toLowerCase() !== 'local-first';
    const editingCentralManagedUser =
        delegatedCentralAuth && Boolean(editingUser?.externalUserId);

    const userStatuses: UserStatus[] = [UserStatus.ACTIVE, UserStatus.INACTIVE, UserStatus.SUSPENDED];
    const statusLabels: Record<UserStatus, string> = {
        [UserStatus.ACTIVE]: 'ใช้งาน',
        [UserStatus.INACTIVE]: 'ไม่ใช้งาน',
        [UserStatus.SUSPENDED]: 'ระงับ'
    };

    const roleLabels: Record<Role, string> = {
        [Role.ADMIN]: 'ผู้ดูแลระบบ',
        [Role.MANAGER]: 'ผู้จัดการ',
        [Role.RECEPTIONIST]: 'พนักงานต้อนรับ',
        [Role.HOUSEKEEPER]: 'แม่บ้าน',
        [Role.MAINTENANCE]: 'ช่างซ่อมบำรุง'
    };

    const handleSearch = () => {
        setActiveFilters({
            name: searchName,
            email: searchEmail,
            roleId: searchRole,
        });
    };

    const fetchData = useCallback(async (pageOptions: PageOptionsDto): Promise<PageDto<UserResponseDto>> => {
        return onFetchData({
            ...pageOptions,
            isAll: false,
            name: activeFilters.name || undefined,
            email: activeFilters.email || undefined,
            roleId: activeFilters.roleId || undefined,
        } as Omit<UserPageOptionsDto, 'skip'> & Record<string, unknown>);
    }, [activeFilters, onFetchData]);

    const validateEmail = (email: string): boolean => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const handleOpenDialog = (user?: UserResponseDto) => {
        setPasswordError('');
        setEmailError('');

        if (user) {
            setEditingUser(user);
            setUpdateFormData({
                name: user.name,
                email: user.email,
                roleId: user.role?.code || '',
                phone: user.phone || '',
                status: user.status,
            });
        } else {
            setEditingUser(null);
            setFormData({
                name: '',
                email: '',
                password: '',
                confirmPassword: '',
                roleId: Role.RECEPTIONIST, // Default role
                phone: '',
                status: UserStatus.ACTIVE,
            });
        }
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setEditingUser(null);
        setOpenSaveConfirm(false);
        setPasswordError('');
        setEmailError('');
    };

    const handleOpenSaveConfirm = () => {
        setPasswordError('');
        setEmailError('');

        if (editingUser) {
            // Validate email for update
            if (updateFormData.email && !validateEmail(updateFormData.email)) {
                setEmailError('รูปแบบอีเมลไม่ถูกต้อง');
                return;
            }
            if (!updateFormData.name || !updateFormData.email || !updateFormData.roleId) {
                return;
            }
        } else {
            // Validate for create
            if (!formData.name || !formData.email || !formData.roleId || !formData.password || !formData.confirmPassword) {
                return;
            }
            if (!validateEmail(formData.email)) {
                setEmailError('รูปแบบอีเมลไม่ถูกต้อง');
                return;
            }
            if (formData.password !== formData.confirmPassword) {
                setPasswordError('รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน');
                return;
            }
            if (formData.password.length < 6) {
                setPasswordError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
                return;
            }
        }

        setOpenSaveConfirm(true);
    };

    const handleSave = async () => {
        try {
            if (editingUser) {
                await onUpdate(
                    editingUser.id,
                    editingCentralManagedUser
                        ? { phone: updateFormData.phone }
                        : updateFormData,
                );
            } else {
                await onCreate(formData);
            }
            handleCloseDialog();
            onRefresh();
        } catch (error: unknown) {
            if (error instanceof Error && error.message) {
                if (error.message.includes('อีเมล')) {
                    setEmailError(error.message);
                } else {
                    setPasswordError(error.message);
                }
            }
            setOpenSaveConfirm(false);
        }
    };

    const handleOpenDeleteDialog = (user: UserResponseDto) => {
        setUserToDelete(user);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (userToDelete) {
            await onDelete(userToDelete.id);
            setOpenDeleteDialog(false);
            setUserToDelete(null);
            onRefresh();
        }
    };

    const handleOpenResetPassword = (user: UserResponseDto) => {
        setSelectedUser(user);
        setResetPasswordData({
            newPassword: '',
            confirmPassword: '',
        });
        setPasswordError('');
        setOpenResetPasswordDialog(true);
    };

    const handleResetPassword = async () => {
        setPasswordError('');

        if (!resetPasswordData.newPassword || !resetPasswordData.confirmPassword) {
            setPasswordError('กรุณากรอกข้อมูลให้ครบถ้วน');
            return;
        }

        if (resetPasswordData.newPassword !== resetPasswordData.confirmPassword) {
            setPasswordError('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
            return;
        }

        if (resetPasswordData.newPassword.length < 6) {
            setPasswordError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
            return;
        }

        try {
            if (selectedUser) {
                await onResetPassword(selectedUser.id, resetPasswordData);
                setOpenResetPasswordDialog(false);
                setSelectedUser(null);
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'เกิดข้อผิดพลาด';
            setPasswordError(message);
        }
    };

    const getStatusColor = (status: UserStatus): 'success' | 'default' | 'error' => {
        switch (status) {
            case 'active': return 'success';
            case 'inactive': return 'default';
            case 'suspended': return 'error';
            default: return 'default';
        }
    };

    const columns: TableColumn<UserResponseDto>[] = [
        {
            id: 'name',
            label: 'ชื่อ',
            minWidth: 150,
            render: (row) => (
                <Typography variant="subtitle2" fontWeight="bold">
                    {row.name}
                    {delegatedCentralAuth && row.externalUserId ? (
                        <Chip
                            label="SaaS core"
                            size="small"
                            color="secondary"
                            variant="outlined"
                            sx={{ ml: 1 }}
                        />
                    ) : null}
                </Typography>
            ),
        },
        {
            id: 'email',
            label: 'อีเมล',
            minWidth: 200,
            render: (row) => (
                <Typography variant="body2">
                    {row.email}
                </Typography>
            ),
        },
        {
            id: 'role',
            label: 'บทบาท',
            minWidth: 120,
            render: (row) => (
                row.role ? (
                    <Chip
                        label={roleLabels[row.role.code as Role] || row.role.code}
                        color="primary"
                        size="small"
                        variant="outlined"
                    />
                ) : (
                    '-'
                )
            ),
        },
        {
            id: 'phone',
            label: 'เบอร์โทร',
            minWidth: 120,
            render: (row) => (
                <Typography variant="body2">
                    {row.phone || '-'}
                </Typography>
            ),
        },
        {
            id: 'status',
            label: 'สถานะ',
            minWidth: 100,
            render: (row) => (
                <Chip
                    label={statusLabels[row.status]}
                    color={getStatusColor(row.status)}
                    size="small"
                />
            ),
        },
        {
            id: 'createdAt',
            label: 'วันที่สร้าง',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2" color="text.secondary">
                    {new Date(row.createdAt).toLocaleDateString('th-TH', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                    })}
                </Typography>
            ),
        },
        {
            id: 'actions',
            label: 'การดำเนินการ',
            minWidth: 150,
            align: 'right',
            render: (row) => (
                <Box>
                    <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(row)}
                        color="primary"
                        title="แก้ไขข้อมูล"
                    >
                        <EditIcon />
                    </IconButton>
                    <IconButton
                        size="small"
                        onClick={() => handleOpenResetPassword(row)}
                        color="warning"
                        title="รีเซ็ตรหัสผ่าน"
                        disabled={delegatedCentralAuth && Boolean(row.externalUserId)}
                    >
                        <LockResetIcon />
                    </IconButton>
                    <IconButton
                        size="small"
                        onClick={() => handleOpenDeleteDialog(row)}
                        color="error"
                        title="ลบผู้ใช้"
                        disabled={delegatedCentralAuth && Boolean(row.externalUserId)}
                    >
                        <DeleteIcon />
                    </IconButton>
                </Box>
            ),
        },
    ];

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
                    <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 'bold', mb: { xs: 0.75, md: 1 } }}>
                        จัดการผู้ใช้
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        จัดการบัญชีผู้ใช้ สิทธิ์การเข้าถึง และบทบาท
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => handleOpenDialog()}
                    disabled={delegatedCentralAuth}
                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                >
                    เพิ่มรายการ
                </Button>
            </Box>

            {delegatedCentralAuth ? (
                <Alert severity="info" sx={{ mb: 3 }}>
                    ผู้ใช้และรหัสผ่านหลักถูกจัดการจากระบบ SaaS core. หน้านี้จะแสดงข้อมูลเพื่ออ้างอิง และแก้ได้เฉพาะข้อมูล local บางส่วนเท่านั้น.
                </Alert>
            ) : null}

            <ServerTable
                columns={columns}
                fetchData={fetchData}
                refreshTrigger={refreshTrigger}
                filters={
                    <Grid2 container spacing={2} sx={{ mb: 3, alignItems: 'flex-end' }}>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <TextField
                                fullWidth
                                size="medium"
                                placeholder="ค้นหาด้วยชื่อ..."
                                value={searchName}
                                onChange={(e) => setSearchName(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon color="action" sx={{ mr: 1 }} />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <TextField
                                fullWidth
                                size="medium"
                                placeholder="ค้นหาด้วยอีเมล..."
                                value={searchEmail}
                                onChange={(e) => setSearchEmail(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon color="action" sx={{ mr: 1 }} />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <TextField
                                select
                                fullWidth
                                label="บทบาท"
                                size="medium"
                                value={searchRole}
                                onChange={(e) => setSearchRole(e.target.value)}
                                SelectProps={{ displayEmpty: true }}
                                InputLabelProps={{ shrink: true }}
                            >
                                <MenuItem value="">ทั้งหมด</MenuItem>
                                {Object.values(Role).map((role) => (
                                    <MenuItem key={role} value={role}>
                                        {roleLabels[role]}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </Grid2>
                        <Grid2
                            size={{ xs: 12, sm: 12, md: 3 }}
                            sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}
                        >
                            <Button
                                variant="contained"
                                startIcon={<SearchIcon />}
                                onClick={handleSearch}
                                sx={{
                                    minWidth: { xs: 0, md: 100 },
                                    width: { xs: '100%', md: 'auto' },
                                    alignSelf: 'flex-end',
                                }}
                            >
                                ค้นหา
                            </Button>
                        </Grid2>
                    </Grid2>
                }
            />

            {/* Create/Edit User Dialog */}
            <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
                <DialogTitle>
                    {editingUser ? 'แก้ไขข้อมูลผู้ใช้' : 'เพิ่มผู้ใช้ใหม่'}
                </DialogTitle>
                <DialogContent>
                    {emailError && (
                        <Alert severity="error" sx={{ mb: 2, mt: 1 }}>
                            {emailError}
                        </Alert>
                    )}
                    {passwordError && (
                        <Alert severity="error" sx={{ mb: 2, mt: emailError ? 0 : 1 }}>
                            {passwordError}
                        </Alert>
                    )}
                    {editingCentralManagedUser ? (
                        <Alert severity="info" sx={{ mb: 2, mt: passwordError || emailError ? 0 : 1 }}>
                            ผู้ใช้คนนี้ถูก sync มาจาก SaaS core. แก้ใน HMS ได้เฉพาะข้อมูล local เช่นเบอร์โทร.
                        </Alert>
                    ) : null}

                    <Grid2 container spacing={2} sx={{ mt: 1 }}>
                        {editingUser ? (
                            // Edit mode - no password fields
                            <>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        label="ชื่อ"
                                        value={updateFormData.name}
                                        onChange={(e) => setUpdateFormData({ ...updateFormData, name: e.target.value })}
                                        fullWidth
                                        required
                                        placeholder="ชื่อผู้ใช้"
                                        disabled={editingCentralManagedUser}
                                    />
                                </Grid2>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        label="อีเมล"
                                        type="email"
                                        value={updateFormData.email}
                                        onChange={(e) => setUpdateFormData({ ...updateFormData, email: e.target.value })}
                                        fullWidth
                                        required
                                        placeholder="email@example.com"
                                        error={!!emailError}
                                        disabled={editingCentralManagedUser}
                                    />
                                </Grid2>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        label="เบอร์โทร"
                                        value={updateFormData.phone}
                                        onChange={(e) => setUpdateFormData({ ...updateFormData, phone: e.target.value })}
                                        fullWidth
                                        placeholder="0812345678"
                                    />
                                </Grid2>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        select
                                        label="บทบาท"
                                        value={updateFormData.roleId}
                                        onChange={(e) => setUpdateFormData({ ...updateFormData, roleId: e.target.value })}
                                        fullWidth
                                        required
                                        disabled={editingCentralManagedUser}
                                    >
                                        {Object.values(Role).map((role) => (
                                            <MenuItem key={role} value={role}>
                                                {roleLabels[role]}
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                </Grid2>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        select
                                        label="สถานะ"
                                        value={updateFormData.status}
                                        onChange={(e) => setUpdateFormData({ ...updateFormData, status: e.target.value as UserStatus })}
                                        fullWidth
                                        required
                                        disabled={editingCentralManagedUser}
                                    >
                                        {userStatuses.map((status) => (
                                            <MenuItem key={status} value={status}>
                                                {statusLabels[status]}
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                </Grid2>
                            </>
                        ) : (
                            // Create mode - with password fields
                            <>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        label="ชื่อ"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        fullWidth
                                        required
                                        placeholder="ชื่อผู้ใช้"
                                    />
                                </Grid2>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        label="อีเมล"
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        fullWidth
                                        required
                                        placeholder="email@example.com"
                                        error={!!emailError}
                                    />
                                </Grid2>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        label="รหัสผ่าน"
                                        type="password"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        fullWidth
                                        required
                                        placeholder="รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)"
                                        error={!!passwordError}
                                        helperText="รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"
                                    />
                                </Grid2>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        label="ยืนยันรหัสผ่าน"
                                        type="password"
                                        value={formData.confirmPassword}
                                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                        fullWidth
                                        required
                                        placeholder="ยืนยันรหัสผ่าน"
                                        error={!!passwordError}
                                    />
                                </Grid2>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        label="เบอร์โทร"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        fullWidth
                                        placeholder="0812345678"
                                    />
                                </Grid2>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        select
                                        label="บทบาท"
                                        value={formData.roleId}
                                        onChange={(e) => setFormData({ ...formData, roleId: e.target.value })}
                                        fullWidth
                                        required
                                    >
                                        {Object.values(Role).map((role) => (
                                            <MenuItem key={role} value={role}>
                                                {roleLabels[role]}
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                </Grid2>
                                <Grid2 size={{ xs: 12 }}>
                                    <TextField
                                        select
                                        label="สถานะ"
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value as UserStatus })}
                                        fullWidth
                                        required
                                    >
                                        {userStatuses.map((status) => (
                                            <MenuItem key={status} value={status}>
                                                {statusLabels[status]}
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                </Grid2>
                            </>
                        )}
                    </Grid2>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>ยกเลิก</Button>
                    <Button
                        onClick={handleOpenSaveConfirm}
                        variant="contained"
                        disabled={
                            editingUser
                                ? !updateFormData.name || !updateFormData.email || !updateFormData.roleId
                                : !formData.name || !formData.email || !formData.roleId || !formData.password || !formData.confirmPassword
                        }
                    >
                        {editingUser ? 'อัปเดต' : 'สร้าง'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Reset Password Dialog */}
            <Dialog open={openResetPasswordDialog} onClose={() => setOpenResetPasswordDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>รีเซ็ตรหัสผ่าน</DialogTitle>
                <DialogContent>
                    {passwordError && (
                        <Alert severity="error" sx={{ mb: 2, mt: 1 }}>
                            {passwordError}
                        </Alert>
                    )}
                    {delegatedCentralAuth && selectedUser?.externalUserId ? (
                        <Alert severity="info" sx={{ mb: 2, mt: 1 }}>
                            รหัสผ่านของผู้ใช้จาก SaaS core ต้องจัดการที่ control plane.
                        </Alert>
                    ) : (
                    <Alert severity="info" sx={{ mb: 2, mt: 1 }}>
                        กรุณาแจ้งรหัสผ่านใหม่ให้ผู้ใช้ทราบ
                    </Alert>
                    )}
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        ผู้ใช้: <strong>{selectedUser?.name}</strong>
                    </Typography>
                    {delegatedCentralAuth && selectedUser?.externalUserId ? null : (
                    <Grid2 container spacing={2}>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="รหัสผ่านใหม่"
                                type="password"
                                value={resetPasswordData.newPassword}
                                onChange={(e) => setResetPasswordData({ ...resetPasswordData, newPassword: e.target.value })}
                                fullWidth
                                required
                                placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)"
                                helperText="รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <TextField
                                label="ยืนยันรหัสผ่านใหม่"
                                type="password"
                                value={resetPasswordData.confirmPassword}
                                onChange={(e) => setResetPasswordData({ ...resetPasswordData, confirmPassword: e.target.value })}
                                fullWidth
                                required
                                placeholder="ยืนยันรหัสผ่านใหม่"
                            />
                        </Grid2>
                    </Grid2>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenResetPasswordDialog(false)}>ยกเลิก</Button>
                    <Button
                        onClick={handleResetPassword}
                        variant="contained"
                        color="info"
                        disabled={
                            delegatedCentralAuth && Boolean(selectedUser?.externalUserId)
                                ? true
                                : !resetPasswordData.newPassword || !resetPasswordData.confirmPassword
                        }
                    >
                        รีเซ็ตรหัสผ่าน
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Save Confirmation Dialog */}
            <DialogConfirm
                open={openSaveConfirm}
                action={editingUser ? "edit" : "create"}
                title={editingUser ? "แก้ไขผู้ใช้" : "เพิ่มผู้ใช้"}
                message={editingUser ? `คุณต้องการแก้ไขข้อมูลผู้ใช้ "${updateFormData.name}" หรือไม่?` : `คุณต้องการเพิ่มผู้ใช้ "${formData.name}" หรือไม่?`}
                onClose={() => setOpenSaveConfirm(false)}
                onSubmit={handleSave}
            />

            {/* Delete Confirmation Dialog */}
            <DialogConfirm
                open={openDeleteDialog}
                action="delete"
                title="ลบผู้ใช้"
                message={`คุณแน่ใจหรือไม่ที่จะลบผู้ใช้ "${userToDelete?.name}"?`}
                onClose={() => setOpenDeleteDialog(false)}
                onSubmit={handleConfirmDelete}
            />
        </Box>
    );
};

export default UsersView;
