import type { RoleResponseDto } from '../roles/role.dto';
import { UserStatus } from '../../enums/auth.enum';

export interface CreateUserDto {
    name: string;
    email: string;
    roleId?: string;
    phone?: string;
    status?: UserStatus;
    password: string;
    confirmPassword: string;
}

export interface UpdateUserDto {
    name?: string;
    email?: string;
    roleId?: string;
    phone?: string;
    status?: UserStatus;
}

export interface ChangePasswordDto {
    oldPassword: string;
    newPassword: string;
    confirmPassword: string;
}

export interface ResetPasswordDto {
    newPassword: string;
    confirmPassword: string;
}

export interface UserResponseDto {
    id: string;
    name: string;
    email: string;
    roleId?: string;
    role?: RoleResponseDto;
    phone?: string;
    status: UserStatus;
    externalUserId?: string | null;
    externalTenantId?: string | null;
    createdAt: Date;
    updatedAt: Date;
}
