export interface CreateRoleDto {
    code: string;
    name: string;
    description?: string;
}

export interface UpdateRoleDto {
    code?: string;
    name?: string;
    description?: string;
}

export interface RoleResponseDto {
    id?: string;
    code: string;
    name: string;
    description?: string;
    createdAt: Date;
    updatedAt: Date;
}
