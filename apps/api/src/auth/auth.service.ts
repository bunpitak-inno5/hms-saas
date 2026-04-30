import {
    ForbiddenException,
    Injectable,
    InternalServerErrorException,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios, { AxiosError } from 'axios';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { User } from '../users/user.entity';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { Hotel } from 'src/hotels/hotel.entity';
import { Role } from 'src/roles/role.entity';

type CentralProjectAccess = {
    id: string;
    key: string;
    name: string;
    loginUrl?: string | null;
    accessStatus?: string | null;
    projectStatus?: string | null;
    expiresAt?: string | null;
    isExpired?: boolean;
    userAccessId?: string | null;
    userAccessStatus?: string | null;
    roleCode?: string | null;
    notes?: string | null;
};

type CentralUserProfile = {
    id: string;
    email: string;
    name: string;
    active: boolean;
    tenantId: string | null;
    tenantCode?: string | null;
    accessibleProjects?: CentralProjectAccess[];
    projectKeys?: string[];
};

type CentralLoginResponse = {
    token?: string;
    accessToken?: string;
    refreshToken: string;
    user: CentralUserProfile;
    authorizedProjectKey?: string | null;
    authorizedProject?: CentralProjectAccess | null;
};

type CentralSessionResponse = CentralUserProfile & {
    authorizedProjectKey?: string | null;
    authorizedProject?: CentralProjectAccess | null;
};

type LocalProjectEntitlement = {
    tenant: {
        id: string;
        code: string;
        name: string;
        status: string;
    };
    project: {
        id: string;
        key: string;
        name: string;
        status: string;
        loginUrl?: string | null;
    };
    tenantAccess: {
        id: string;
        status: string;
        expiresAt?: string | null;
        isExpired?: boolean;
        notes?: string | null;
    } | null;
    user: {
        id: string;
        email: string;
        name: string;
        active: boolean;
    } | null;
    userAccess: {
        id: string;
        status: string;
        roleCode?: string | null;
        notes?: string | null;
    } | null;
    roleCode?: string | null;
};

type LocalJwtPayload = {
    sub: string;
    email: string;
    roleId: string;
    hotelId?: string;
};

type AuthenticatedRequestUser = {
    id: string;
    email: string;
    name: string;
    roleId: string;
    roleCode: string;
    roleEntityId: string | null;
    hotelId?: string;
    centralUserId: string | null;
    tenantId: string | null;
};

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectRepository(Hotel)
        private readonly hotelRepository: Repository<Hotel>,
        @InjectRepository(Role)
        private readonly roleRepository: Repository<Role>,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
    ) { }

    private isCentralAuthEnabled() {
        return ['1', 'true', 'yes', 'on'].includes(
            (this.configService.get<string>('USE_CENTRAL_AUTH') ?? '')
                .trim()
                .toLowerCase(),
        );
    }

    private centralAuthFlow() {
        return (
            this.configService.get<string>('CENTRAL_AUTH_FLOW') ??
            'delegated'
        )
            .trim()
            .toLowerCase();
    }

    private isDelegatedCentralAuthFlow() {
        return this.isCentralAuthEnabled() && this.centralAuthFlow() !== 'local-first';
    }

    private isLocalFirstCentralAuthFlow() {
        return this.isCentralAuthEnabled() && this.centralAuthFlow() === 'local-first';
    }

    private shouldSyncRoleFromCentralInLocalFirstFlow() {
        const raw = (
            this.configService.get<string>('CENTRAL_SYNC_ROLE_FROM_CORE') ??
            'true'
        )
            .trim()
            .toLowerCase();
        return !['0', 'false', 'no', 'off'].includes(raw);
    }

    private refreshSecret() {
        return this.configService.get<string>('JWT_REFRESH_SECRET') || 'refresh-secret';
    }

    private centralAuthApiUrl() {
        const url = this.configService.get<string>('CENTRAL_AUTH_API_URL')?.trim();
        if (!url) {
            throw new InternalServerErrorException(
                'CENTRAL_AUTH_API_URL is not configured',
            );
        }
        return url;
    }

    private centralProjectKey() {
        return (
            this.configService.get<string>('CENTRAL_AUTH_PROJECT_KEY')?.trim() ||
            'hms-saas'
        );
    }

    private centralServiceToken() {
        const token = this.configService.get<string>('CENTRAL_SERVICE_TOKEN')?.trim();
        if (!token) {
            throw new InternalServerErrorException(
                'CENTRAL_SERVICE_TOKEN is not configured',
            );
        }
        return token;
    }

    private centralDefaultRoleCode() {
        return (
            this.configService.get<string>('CENTRAL_AUTH_DEFAULT_ROLE')?.trim() ||
            'admin'
        );
    }

    private centralTimeoutMs() {
        const raw = this.configService.get<string>('CENTRAL_AUTH_TIMEOUT_MS');
        const value = raw ? Number.parseInt(raw, 10) : 10000;
        return Number.isFinite(value) && value > 0 ? value : 10000;
    }

    private centralTenantCode() {
        return this.configService.get<string>('CENTRAL_TENANT_CODE')?.trim() || null;
    }

    private centralTenantId() {
        return this.configService.get<string>('CENTRAL_TENANT_ID')?.trim() || null;
    }

    private normalizeEmail(email?: string | null) {
        const normalized = email?.trim().toLowerCase() || '';
        return normalized || null;
    }

    private normalizeRoleCode(roleCode?: string | null) {
        const normalized = roleCode?.trim().toLowerCase() || '';
        return normalized || null;
    }

    private resolveCentralTenantBinding(boundTenantId?: string | null) {
        const tenantId =
            this.centralTenantId() ||
            boundTenantId?.trim() ||
            null;
        const tenantCode = tenantId ? null : this.centralTenantCode();

        if (!tenantId && !tenantCode) {
            throw new InternalServerErrorException(
                'CENTRAL_TENANT_ID or CENTRAL_TENANT_CODE is required for local-first auth',
            );
        }

        return { tenantId, tenantCode };
    }

    private async findHotel() {
        return this.hotelRepository.findOne({ where: {} });
    }

    private async findUserWithRoleById(id: string) {
        return this.userRepository
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.role', 'role')
            .where('user.id = :id', { id })
            .getOne();
    }

    private toRequestUser(
        user: User & { role?: Role | null },
        hotel: Hotel | null,
    ): AuthenticatedRequestUser {
        const roleCode = user.role?.code || '';

        return {
            id: user.id,
            email: user.email,
            name: user.name,
            roleId: roleCode || user.roleId || '',
            roleCode,
            roleEntityId: user.roleId || null,
            hotelId: hotel?.id,
            centralUserId: user.externalUserId ?? null,
            tenantId: user.externalTenantId ?? null,
        };
    }

    private buildLocalJwtPayload(user: User, hotel: Hotel | null): LocalJwtPayload {
        return {
            sub: user.id,
            email: user.email,
            roleId: user.roleId,
            hotelId: hotel?.id,
        };
    }

    private toAuthResponse(
        user: User & { role?: Role | null },
        hotel: Hotel | null,
        accessToken: string,
        refreshToken: string,
    ): AuthResponseDto {
        return {
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                roleId: user.roleId,
                roleCode: user.role?.code || '',
                hotelId: hotel?.id || '',
                phone: user.phone || undefined,
                externalUserId: user.externalUserId ?? undefined,
                externalTenantId: user.externalTenantId ?? undefined,
            },
        };
    }

    private async issueLocalTokens(user: User, hotel: Hotel | null) {
        const payload = this.buildLocalJwtPayload(user, hotel);
        const accessToken = this.jwtService.sign(payload);
        const refreshToken = this.jwtService.sign(payload, {
            secret: this.refreshSecret(),
            expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as any,
        });

        await this.userRepository.update(user.id, { refreshToken });

        return { accessToken, refreshToken };
    }

    private async callCentral<T>(config: {
        method: 'get' | 'post';
        path: string;
        data?: unknown;
        token?: string;
        params?: Record<string, string | undefined>;
        headers?: Record<string, string | undefined>;
    }) {
        try {
            const response = await axios.request<T>({
                baseURL: this.centralAuthApiUrl(),
                url: config.path,
                method: config.method,
                data: config.data,
                params: config.params,
                timeout: this.centralTimeoutMs(),
                headers: {
                    ...(config.token
                        ? { Authorization: `Bearer ${config.token}` }
                        : {}),
                    ...(config.headers ?? {}),
                },
            });

            return response.data;
        } catch (error) {
            if (axios.isAxiosError(error)) {
                this.rethrowCentralError(error);
            }

            throw error;
        }
    }

    private rethrowCentralError(error: AxiosError) {
        const message =
            (typeof error.response?.data === 'object' &&
                error.response?.data &&
                'message' in error.response.data &&
                typeof error.response.data.message === 'string' &&
                error.response.data.message) ||
            error.message ||
            'Central auth request failed';

        if (error.response?.status === 403) {
            throw new ForbiddenException(message);
        }

        if (error.response?.status === 401) {
            throw new UnauthorizedException(message);
        }

        throw new InternalServerErrorException(message);
    }

    async syncCentralProjectUserCountFromLocalUsers(options?: {
        tenantId?: string | null;
    }) {
        if (!this.isLocalFirstCentralAuthFlow()) {
            return null;
        }

        const [provisionedUserCount, activeUserCount] = await Promise.all([
            this.userRepository.createQueryBuilder('user').getCount(),
            this.userRepository
                .createQueryBuilder('user')
                .where('user.status = :status', { status: 'active' })
                .getCount(),
        ]);

        const { tenantId, tenantCode } = this.resolveCentralTenantBinding(
            options?.tenantId ?? null,
        );

        return this.callCentral({
            method: 'post',
            path: '/saas-projects/service/sync-tenant-user-count',
            headers: {
                'x-service-token': this.centralServiceToken(),
            },
            data: {
                projectKey: this.centralProjectKey(),
                tenantId,
                tenantCode,
                provisionedUserCount,
                activeUserCount,
            },
        });
    }

    async validateUser(email: string, password: string): Promise<User | null> {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.role', 'role')
            .where('user.email = :email', { email })
            .addSelect('user.password')
            .getOne();

        if (!user || !user.password) {
            return null;
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return null;
        }

        return user;
    }

    private async loginWithLocalAuth(loginDto: LoginDto): Promise<AuthResponseDto> {
        const user = await this.validateUser(loginDto.email, loginDto.password);

        if (!user) {
            throw new UnauthorizedException('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
        }

        if (user.status !== 'active') {
            throw new UnauthorizedException(
                'บัญชีผู้ใช้ไม่ได้เปิดใช้งาน กรุณาติดต่อผู้ดูแลระบบ',
            );
        }

        const hotel = await this.findHotel();
        const { accessToken, refreshToken } = await this.issueLocalTokens(
            user,
            hotel,
        );

        return this.toAuthResponse(user, hotel, accessToken, refreshToken);
    }

    private async resolveCentralRoleId(
        centralUser: CentralUserProfile,
        existingRoleId?: string | null,
        authorizedProject?: CentralProjectAccess | null,
    ) {
        const centralRoleCode = this.normalizeRoleCode(
            authorizedProject?.roleCode,
        );
        const targetRoleCode = centralRoleCode || this.centralDefaultRoleCode();

        const role = await this.roleRepository.findOne({
            where: { code: targetRoleCode },
        });

        if (role) {
            return role.id;
        }

        if (existingRoleId) {
            return existingRoleId;
        }

        throw new InternalServerErrorException(
            `Central role "${targetRoleCode}" was not found in HMS`,
        );
    }

    private async syncCentralShadowUser(
        centralUser: CentralUserProfile,
        authorizedProject?: CentralProjectAccess | null,
    ) {
        const existing = await this.userRepository
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.role', 'role')
            .where('user.externalUserId = :externalUserId', {
                externalUserId: centralUser.id,
            })
            .orWhere('LOWER(user.email) = LOWER(:email)', {
                email: centralUser.email,
            })
            .getOne();

        const roleId = await this.resolveCentralRoleId(
            centralUser,
            existing?.roleId,
            authorizedProject,
        );
        const payload = {
            externalUserId: centralUser.id,
            externalTenantId: centralUser.tenantId,
            name: centralUser.name,
            email: centralUser.email,
            roleId,
            status: centralUser.active ? 'active' : 'inactive',
        };

        if (existing) {
            await this.userRepository.update(existing.id, payload);
            return this.findUserWithRoleById(existing.id);
        }

        const created = await this.userRepository.save({
            ...payload,
            password: await this.hashPassword(randomUUID()),
        });

        return this.findUserWithRoleById(created.id);
    }

    private async loginWithCentralAuth(loginDto: LoginDto): Promise<AuthResponseDto> {
        const centralResponse = await this.callCentral<CentralLoginResponse>({
            method: 'post',
            path: '/auth/login',
            data: {
                email: loginDto.email,
                password: loginDto.password,
                remember: false,
                projectKey: this.centralProjectKey(),
            },
        });

        const accessToken = centralResponse.accessToken || centralResponse.token;
        if (!accessToken || !centralResponse.refreshToken) {
            throw new InternalServerErrorException(
                'Central auth response is missing tokens',
            );
        }

        const user = await this.syncCentralShadowUser(
            centralResponse.user,
            centralResponse.authorizedProject,
        );
        if (!user) {
            throw new InternalServerErrorException(
                'Failed to sync central user into HMS',
            );
        }

        const hotel = await this.findHotel();
        return this.toAuthResponse(
            user,
            hotel,
            accessToken,
            centralResponse.refreshToken,
        );
    }

    private async validateCentralProjectAccessForLocalUser(user: User) {
        return this.callCentral<LocalProjectEntitlement>({
            method: 'post',
            path: '/auth/service/validate-project-access',
            headers: {
                'x-service-token': this.centralServiceToken(),
            },
            data: {
                projectKey: this.centralProjectKey(),
                tenantId: this.centralTenantId() || user.externalTenantId || undefined,
                tenantCode: this.centralTenantCode() || undefined,
                userEmail: user.email,
                coreUserId: user.externalUserId || undefined,
            },
        });
    }

    private async syncLocalUserFromEntitlement(
        user: User,
        entitlement: LocalProjectEntitlement,
    ) {
        const patch: Partial<User> = {};

        if (entitlement.user?.id && entitlement.user.id !== user.externalUserId) {
            patch.externalUserId = entitlement.user.id;
        }

        if (entitlement.tenant?.id && entitlement.tenant.id !== user.externalTenantId) {
            patch.externalTenantId = entitlement.tenant.id;
        }

        if (
            this.shouldSyncRoleFromCentralInLocalFirstFlow() &&
            entitlement.roleCode
        ) {
            const centralRole = await this.roleRepository.findOne({
                where: { code: entitlement.roleCode },
            });

            if (!centralRole) {
                throw new InternalServerErrorException(
                    `Central role "${entitlement.roleCode}" was not found in HMS`,
                );
            }

            if (centralRole.id !== user.roleId) {
                patch.roleId = centralRole.id;
            }
        }

        if (Object.keys(patch).length === 0) {
            return this.findUserWithRoleById(user.id);
        }

        await this.userRepository.update(user.id, patch);
        return this.findUserWithRoleById(user.id);
    }

    private async loginWithLocalAuthAndCentralValidation(
        loginDto: LoginDto,
    ): Promise<AuthResponseDto> {
        const localUser = await this.validateUser(loginDto.email, loginDto.password);

        if (!localUser) {
            throw new UnauthorizedException('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
        }

        if (localUser.status !== 'active') {
            throw new UnauthorizedException(
                'บัญชีผู้ใช้ไม่ได้เปิดใช้งาน กรุณาติดต่อผู้ดูแลระบบ',
            );
        }

        const entitlement = await this.validateCentralProjectAccessForLocalUser(
            localUser,
        );
        const syncedUser = await this.syncLocalUserFromEntitlement(
            localUser,
            entitlement,
        );

        if (!syncedUser) {
            throw new InternalServerErrorException(
                'Failed to sync local user after central entitlement validation',
            );
        }

        const hotel = await this.findHotel();
        const { accessToken, refreshToken } = await this.issueLocalTokens(
            syncedUser,
            hotel,
        );

        return this.toAuthResponse(syncedUser, hotel, accessToken, refreshToken);
    }

    async login(loginDto: LoginDto): Promise<AuthResponseDto> {
        if (this.isDelegatedCentralAuthFlow()) {
            return this.loginWithCentralAuth(loginDto);
        }

        if (this.isLocalFirstCentralAuthFlow()) {
            return this.loginWithLocalAuthAndCentralValidation(loginDto);
        }

        return this.loginWithLocalAuth(loginDto);
    }

    async hashPassword(password: string): Promise<string> {
        const saltRounds = 10;
        return bcrypt.hash(password, saltRounds);
    }

    private async refreshWithLocalAuth(refreshTokenDto: {
        refreshToken: string;
    }): Promise<{ accessToken: string; }> {
        try {
            const payload = this.jwtService.verify<LocalJwtPayload>(
                refreshTokenDto.refreshToken,
                {
                    secret: this.refreshSecret(),
                },
            );

            const user = await this.userRepository
                .createQueryBuilder('user')
                .where('user.id = :id', { id: payload.sub })
                .addSelect('user.refreshToken')
                .getOne();

            if (!user || user.refreshToken !== refreshTokenDto.refreshToken) {
                throw new UnauthorizedException('Invalid refresh token');
            }

            if (user.status !== 'active') {
                throw new UnauthorizedException('User account is not active');
            }

            let resolvedUser = await this.findUserWithRoleById(user.id);
            if (!resolvedUser) {
                throw new UnauthorizedException('User account is not active');
            }

            if (this.isLocalFirstCentralAuthFlow()) {
                const entitlement = await this.validateCentralProjectAccessForLocalUser(
                    user,
                );
                const syncedUser = await this.syncLocalUserFromEntitlement(
                    user,
                    entitlement,
                );
                if (syncedUser) {
                    resolvedUser = syncedUser;
                }
            }

            const hotel = await this.findHotel();

            return {
                accessToken: this.jwtService.sign(
                    this.buildLocalJwtPayload(resolvedUser, hotel),
                ),
            };
        } catch {
            throw new UnauthorizedException('Invalid refresh token');
        }
    }

    async refreshToken(refreshTokenDto: {
        refreshToken: string;
    }): Promise<{ accessToken: string; }> {
        if (!this.isCentralAuthEnabled() || this.isLocalFirstCentralAuthFlow()) {
            return this.refreshWithLocalAuth(refreshTokenDto);
        }

        const centralResponse = await this.callCentral<{
            token?: string;
            accessToken?: string;
        }>({
            method: 'post',
            path: '/auth/refresh',
            data: {
                refreshToken: refreshTokenDto.refreshToken,
                projectKey: this.centralProjectKey(),
            },
        });

        const accessToken = centralResponse.accessToken || centralResponse.token;
        if (!accessToken) {
            throw new InternalServerErrorException(
                'Central auth refresh response is missing accessToken',
            );
        }

        return { accessToken };
    }

    async validateAccessToken(token: string) {
        if (this.isDelegatedCentralAuthFlow()) {
            const centralSession = await this.callCentral<CentralSessionResponse>({
                method: 'get',
                path: '/auth/me',
                token,
                params: {
                    projectKey: this.centralProjectKey(),
                },
            });

            const syncedUser = await this.syncCentralShadowUser(
                centralSession,
                centralSession.authorizedProject,
            );

            if (!syncedUser) {
                throw new InternalServerErrorException(
                    'Failed to sync local user after central entitlement validation',
                );
            }

            const hotel = await this.findHotel();
            return this.toRequestUser(syncedUser, hotel);
        }

        let payload: LocalJwtPayload;
        try {
            payload = this.jwtService.verify<LocalJwtPayload>(token);
        } catch {
            throw new UnauthorizedException('Invalid token');
        }

        const user = await this.userRepository.findOne({
            where: { id: payload.sub },
        });

        if (!user || user.status !== 'active') {
            throw new UnauthorizedException('User not found or inactive');
        }

        let resolvedUser = await this.findUserWithRoleById(user.id);
        if (!resolvedUser) {
            throw new UnauthorizedException('User not found or inactive');
        }

        if (this.isLocalFirstCentralAuthFlow()) {
            const entitlement = await this.validateCentralProjectAccessForLocalUser(
                user,
            );
            const syncedUser = await this.syncLocalUserFromEntitlement(
                user,
                entitlement,
            );

            if (!syncedUser) {
                throw new InternalServerErrorException(
                    'Failed to sync local user after central entitlement validation',
                );
            }

            resolvedUser = syncedUser;
        }

        const hotel = await this.findHotel();
        return this.toRequestUser(resolvedUser, hotel);
    }
}
