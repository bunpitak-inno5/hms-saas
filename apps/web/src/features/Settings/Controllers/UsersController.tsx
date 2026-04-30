import React, { useCallback, useState } from 'react';
import { useSnackbar } from 'notistack';
import UsersView from '../Views/UsersView';
import { usersStore } from '@/stores';
import { type CreateUserDto, type UpdateUserDto, type ResetPasswordDto, type UserResponseDto, type UserPageOptionsDto, type PageDto } from '@hms/shared';
import { usersService } from '../Services/usersService';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const UsersController: React.FC = () => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const { isLoading: isTableLoading, run: runTableLoad } = useLoadingCounter();
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleRefresh = useCallback(() => {
        setRefreshTrigger(prev => prev + 1);
    }, []);

    const handleCreate = useCallback(async (data: CreateUserDto): Promise<UserResponseDto> => {
        return runPageLoad(async () => {
            try {
                const newUser = await usersService.create(data);
                usersStore.addUser(newUser);
                enqueueSnackbar('เพิ่มผู้ใช้เรียบร้อยแล้ว', { variant: 'success' });
                handleRefresh();
                return newUser;
            } catch (error: unknown) {
                const message = (error as { response?: { data?: { message?: string; }; }; })?.response?.data?.message || 'ไม่สามารถเพิ่มผู้ใช้ได้';
                enqueueSnackbar(message, { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, handleRefresh, runPageLoad]);

    const handleUpdate = useCallback(async (id: string, data: UpdateUserDto): Promise<UserResponseDto> => {
        return runPageLoad(async () => {
            try {
                const updatedUser = await usersService.update(id, data);
                usersStore.updateUser(id, updatedUser);
                enqueueSnackbar('อัปเดตผู้ใช้เรียบร้อยแล้ว', { variant: 'success' });
                handleRefresh();
                return updatedUser;
            } catch (error: unknown) {
                const message = (error as { response?: { data?: { message?: string; }; }; })?.response?.data?.message || 'ไม่สามารถอัปเดตผู้ใช้ได้';
                enqueueSnackbar(message, { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, handleRefresh, runPageLoad]);

    const handleDelete = useCallback(async (id: string): Promise<void> => {
        return runPageLoad(async () => {
            try {
                await usersService.delete(id);
                usersStore.removeUser(id);
                enqueueSnackbar('ลบผู้ใช้เรียบร้อยแล้ว', { variant: 'success' });
                handleRefresh();
            } catch (error: unknown) {
                enqueueSnackbar('ไม่สามารถลบผู้ใช้ได้', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, handleRefresh, runPageLoad]);

    const handleResetPassword = useCallback(async (id: string, data: ResetPasswordDto): Promise<void> => {
        return runPageLoad(async () => {
            try {
                await usersService.resetPassword(id, data);
                enqueueSnackbar('รีเซ็ตรหัสผ่านเรียบร้อยแล้ว', { variant: 'success' });
            } catch (error: unknown) {
                const message = (error as { response?: { data?: { message?: string; }; }; })?.response?.data?.message || 'ไม่สามารถรีเซ็ตรหัสผ่านได้';
                enqueueSnackbar(message, { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, runPageLoad]);

    const handleFetchData = useCallback(async (params: Omit<UserPageOptionsDto, 'skip'>): Promise<PageDto<UserResponseDto>> => {
        return runTableLoad(async () => {
            return usersService.getAll(params);
        });
    }, [runTableLoad]);

    return (
        <>
            <UsersView
                users={usersStore.users}
                onRefresh={handleRefresh}
                onFetchData={handleFetchData}
                onCreate={handleCreate}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
                onResetPassword={handleResetPassword}
                refreshTrigger={refreshTrigger}
            />
            <LoadingBackdrop open={isPageLoading || isTableLoading} message="กำลังโหลดข้อมูลผู้ใช้..." />
        </>
    );
};

export default UsersController;
