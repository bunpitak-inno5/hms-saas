import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    UseGuards,
    Req,
} from '@nestjs/common';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto, ChangePasswordDto, ResetPasswordDto, UserPageOptionsDto } from '../../../../packages/shared/src';
import { IPaginationOptions } from '../common/interfaces/pagination.interface';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../../../../packages/shared/src/enums/roles.enum';

@Controller('users')
// @UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
    constructor(
        private readonly usersService: UsersService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    // @Roles(Role.ADMIN)
    @UseGuards(JwtAuthGuard)
    async create(@Body() createUserDto: CreateUserDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.usersService.createUser(
            createUserDto,
            req.user?.tenantId ?? null,
        );
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.USER,
            details: { userData: createUserDto }
        });
        return result;
    }

    @Get()
    @Roles(Role.ADMIN, Role.MANAGER)
    findAll(@Query() pageOptionsDto: UserPageOptionsDto) {
        return this.usersService.findAllUsers(pageOptionsDto);
    }

    @Get(':id')
    @Roles(Role.ADMIN, Role.MANAGER)
    findOne(@Param('id') id: string) {
        return this.usersService.findOne(id);
    }

    @Patch(':id')
    @Roles(Role.ADMIN)
    @UseGuards(JwtAuthGuard)
    async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.usersService.updateUser(
            id,
            updateUserDto,
            req.user?.tenantId ?? null,
        );
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.USER,
            details: { userId: id, updatedData: updateUserDto }
        });
        return result;
    }

    @Post(':id/change-password')
    // @Roles(Role.ADMIN, Role.MANAGER, Role.RECEPTIONIST, Role.HOUSEKEEPER, Role.MAINTENANCE)
    changePassword(@Param('id') id: string, @Body() changePasswordDto: ChangePasswordDto) {
        return this.usersService.changePassword(id, changePasswordDto);
    }

    @Post(':id/reset-password')
    // @Roles(Role.ADMIN)
    resetPassword(@Param('id') id: string, @Body() resetPasswordDto: ResetPasswordDto) {
        return this.usersService.resetPassword(id, resetPasswordDto);
    }

    @Delete(':id')
    @Roles(Role.ADMIN)
    @UseGuards(JwtAuthGuard)
    async remove(@Param('id') id: string, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.usersService.remove(
            id,
            req.user?.tenantId ?? null,
        );
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.USER,
            details: { userId: id }
        });
        return result;
    }

    @Get('email/:email')
    @Roles(Role.ADMIN, Role.MANAGER)
    findByEmail(@Param('email') email: string) {
        return this.usersService.findByEmail(email);
    }
}
