import { makeAutoObservable } from 'mobx';
import type { UserResponseDto } from '@hms/shared';

type UserStatus = 'active' | 'inactive' | 'suspended';

class UsersStore {
    users: UserResponseDto[] = [];

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    // ============================================
    // Computed Values (Getters)
    // ============================================

    get activeUsers(): UserResponseDto[] {
        return this.users.filter(user => user.status === 'active');
    }

    get inactiveUsers(): UserResponseDto[] {
        return this.users.filter(user => user.status === 'inactive');
    }

    get suspendedUsers(): UserResponseDto[] {
        return this.users.filter(user => user.status === 'suspended');
    }

    get userCount(): number {
        return this.users.length;
    }

    get maintenanceStaff(): UserResponseDto[] {
        return this.users.filter(user =>
            user.status === 'active' &&
            user.role?.code === 'maintenance'
        );
    }

    getUserById(id: string): UserResponseDto | undefined {
        return this.users.find(user => user.id === id);
    }

    getUsersByStatus(status: UserStatus): UserResponseDto[] {
        return this.users.filter(user => user.status === status);
    }

    getUserByEmail(email: string): UserResponseDto | undefined {
        return this.users.find(user => user.email === email);
    }

    getUsersByRoleCode(code: string): UserResponseDto[] {
        return this.users.filter(user => user?.role && user?.role.code === code);
    }

    // ============================================
    // State Setters - No API Calls
    // ============================================

    setUsers(users: UserResponseDto[]): void {
        this.users = users;
    }

    addUser(user: UserResponseDto): void {
        this.users.push(user);
    }

    updateUser(id: string, updatedUser: UserResponseDto): void {
        const index = this.users.findIndex(u => u.id === id);
        if (index !== -1) {
            this.users[index] = updatedUser;
        }
    }

    removeUser(id: string): void {
        this.users = this.users.filter(u => u.id !== id);
    }

    reset(): void {
        this.users = [];
    }
}

export const usersStore = new UsersStore();
