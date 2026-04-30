import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../auth/auth.service';
import { BaseService } from '../common/services/base.service';
import { User } from './user.entity';
import { CreateUserDto, UpdateUserDto, ChangePasswordDto, ResetPasswordDto, UserPageOptionsDto, PageDto, PageMetaDto } from '../../../../packages/shared/src';
import { Role } from 'src/roles/role.entity';

@Injectable()
export class UsersService extends BaseService<User> {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectRepository(Role)
        private readonly roleRepository: Repository<Role>,
        private readonly configService: ConfigService,
        private readonly authService: AuthService,
    ) {
        super(userRepository);
    }

    private isCentralAuthEnabled() {
        return ['1', 'true', 'yes', 'on'].includes(
            (this.configService.get<string>('USE_CENTRAL_AUTH') ?? '')
                .trim()
                .toLowerCase(),
        );
    }

    private isDelegatedCentralAuthFlow() {
        if (!this.isCentralAuthEnabled()) {
            return false;
        }

        return (
            (this.configService.get<string>('CENTRAL_AUTH_FLOW') ?? '')
                .trim()
                .toLowerCase() !== 'local-first'
        );
    }

    private assertLocalCredentialManagementEnabled() {
        if (!this.isDelegatedCentralAuthFlow()) {
            return;
        }

        throw new BadRequestException(
            'บัญชีผู้ใช้และรหัสผ่านถูกจัดการจากระบบ SaaS กลาง กรุณาไปจัดการที่ control plane',
        );
    }

    async findAllUsers(pageOptionsDto: UserPageOptionsDto): Promise<PageDto<User>> {
        const queryBuilder = this.userRepository.createQueryBuilder('user');

        queryBuilder.leftJoinAndSelect('user.role', 'role');

        if (pageOptionsDto.name) {
            queryBuilder.andWhere('LOWER(user.name) LIKE LOWER(:name)', { name: `%${pageOptionsDto.name}%` });
        }

        if (pageOptionsDto.email) {
            queryBuilder.andWhere('LOWER(user.email) LIKE LOWER(:email)', { email: `%${pageOptionsDto.email}%` });
        }

        if (pageOptionsDto.roleId) {
            queryBuilder.andWhere('role.code = :roleId', { roleId: pageOptionsDto.roleId });
        }

        queryBuilder
            .orderBy(`user.${pageOptionsDto.orderBy || 'createdAt'}`, pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }

    async findByEmail(email: string): Promise<User | null> {
        return await this.userRepository.findOne({
            where: { email },
            select: [
                'id',
                'name',
                'email',
                'roleId',
                'phone',
                'status',
                'password',
                'createdAt',
                'updatedAt',
                'externalUserId',
                'externalTenantId',
            ],
        });
    }

    async createUser(
        createUserDto: CreateUserDto,
        contextTenantId?: string | null,
    ): Promise<User> {
        this.assertLocalCredentialManagementEnabled();

        if (createUserDto.password !== createUserDto.confirmPassword) {
            throw new BadRequestException('รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน');
        }

        const existingUser = await this.findByEmail(createUserDto.email);
        if (existingUser) {
            throw new BadRequestException('อีเมลนี้ถูกใช้งานแล้ว');
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(createUserDto.email)) {
            throw new BadRequestException('รูปแบบอีเมลไม่ถูกต้อง');
        }

        if (createUserDto.roleId) {
            const role = await this.roleRepository.findOne({ where: { code: createUserDto.roleId } });
            if (!role) {
                throw new BadRequestException('ไม่พบบทบาทที่ระบุ');
            }
            createUserDto.roleId = role.id;
        }

        const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
        const { password, confirmPassword, ...userData } = createUserDto;

        const createdUser = await this.userRepository.save({
            ...userData,
            externalTenantId: contextTenantId ?? undefined,
            password: hashedPassword,
        });

        try {
            await this.authService.syncCentralProjectUserCountFromLocalUsers({
                tenantId: contextTenantId,
            });
        } catch (error) {
            await this.userRepository.delete(createdUser.id);
            throw error;
        }

        return createdUser;
    }

    async updateUser(
        id: string,
        updateUserDto: UpdateUserDto,
        contextTenantId?: string | null,
    ): Promise<User> {
        const currentUser = await this.userRepository.findOne({
            where: { id },
            select: ['id', 'name', 'email', 'roleId', 'phone', 'status', 'externalTenantId'],
        });

        if (!currentUser) {
            throw new BadRequestException('ไม่พบผู้ใช้');
        }

        if (this.isDelegatedCentralAuthFlow()) {
            const targetUser = await this.userRepository.findOne({
                where: { id },
                select: ['id', 'externalUserId'],
            });

            if (targetUser?.externalUserId && (updateUserDto.name || updateUserDto.email)) {
                throw new BadRequestException(
                    'ชื่อและอีเมลของผู้ใช้จากระบบ SaaS กลางต้องแก้ไขที่ control plane',
                );
            }

            if (targetUser?.externalUserId && updateUserDto.roleId) {
                throw new BadRequestException(
                    'บทบาทของผู้ใช้จากระบบ SaaS กลางต้องแก้ไขที่ control plane',
                );
            }

            if (targetUser?.externalUserId && updateUserDto.status) {
                throw new BadRequestException(
                    'สถานะของผู้ใช้จากระบบ SaaS กลางต้องแก้ไขที่ control plane',
                );
            }
        }

        if (updateUserDto.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(updateUserDto.email)) {
                throw new BadRequestException('รูปแบบอีเมลไม่ถูกต้อง');
            }

            const existingUser = await this.findByEmail(updateUserDto.email);
            if (existingUser && existingUser.id !== id) {
                throw new BadRequestException('อีเมลนี้ถูกใช้งานแล้ว');
            }
        }

        if (updateUserDto.roleId) {
            const role = await this.roleRepository.findOne({ where: { code: updateUserDto.roleId } });
            if (!role) {
                throw new BadRequestException('ไม่พบบทบาทที่ระบุ');
            }
            updateUserDto.roleId = role.id;
        }

        const updatedUser = await this.update(id, updateUserDto);

        try {
            await this.authService.syncCentralProjectUserCountFromLocalUsers({
                tenantId: currentUser.externalTenantId ?? contextTenantId,
            });
        } catch (error) {
            await this.userRepository.update(id, {
                name: currentUser.name,
                email: currentUser.email,
                roleId: currentUser.roleId,
                phone: currentUser.phone,
                status: currentUser.status,
                externalTenantId: currentUser.externalTenantId,
            });
            throw error;
        }

        return updatedUser;
    }

    async remove(id: string, contextTenantId?: string | null): Promise<void> {
        this.assertLocalCredentialManagementEnabled();

        const targetUser = await this.userRepository.findOne({
            where: { id },
            select: ['id', 'externalTenantId'],
        });

        if (!targetUser) {
            throw new BadRequestException('ไม่พบผู้ใช้');
        }

        await super.remove(id);

        try {
            await this.authService.syncCentralProjectUserCountFromLocalUsers({
                tenantId: targetUser.externalTenantId ?? contextTenantId,
            });
        } catch (error) {
            await this.userRepository.restore(id);
            throw error;
        }
    }

    async changePassword(userId: string, changePasswordDto: ChangePasswordDto): Promise<{ message: string; }> {
        this.assertLocalCredentialManagementEnabled();

        if (changePasswordDto.newPassword !== changePasswordDto.confirmPassword) {
            throw new BadRequestException('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
        }

        const user = await this.userRepository.findOne({
            where: { id: userId },
            select: ['id', 'password'],
        });

        if (!user) {
            throw new BadRequestException('ไม่พบผู้ใช้');
        }

        const isPasswordValid = await bcrypt.compare(changePasswordDto.oldPassword, user.password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('รหัสผ่านเก่าไม่ถูกต้อง');
        }

        const hashedPassword = await bcrypt.hash(changePasswordDto.newPassword, 10);
        await this.userRepository.update(userId, { password: hashedPassword });

        return { message: 'เปลี่ยนรหัสผ่านสำเร็จ' };
    }

    async resetPassword(userId: string, resetPasswordDto: ResetPasswordDto): Promise<{ message: string; }> {
        this.assertLocalCredentialManagementEnabled();

        if (resetPasswordDto.newPassword !== resetPasswordDto.confirmPassword) {
            throw new BadRequestException('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
        }

        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new BadRequestException('ไม่พบผู้ใช้');
        }

        const hashedPassword = await bcrypt.hash(resetPasswordDto.newPassword, 10);
        await this.userRepository.update(userId, { password: hashedPassword });

        return { message: 'รีเซ็ตรหัสผ่านสำเร็จ' };
    }
}
