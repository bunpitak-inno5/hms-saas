import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../../../../packages/shared/src/enums/roles.enum';
import { ExtraChargesService } from './extra-charges.service';

@Controller('extra-charges')
@UseGuards(JwtAuthGuard, RolesGuard)

export class ExtraChargesController {
    constructor(
        private readonly service: ExtraChargesService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    async create(@Request() req, @Body() dto: any) {
        const hotelId = req.user.hotelId;
        const userId = req.user.userId || req.user.id || 'unknown-user';
        const result = await this.service.create(hotelId, dto, userId);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.EXTRA_CHARGE,
            details: { hotelId, extraChargeData: dto }
        });
        return result;
    }

    @Get('room/:roomId')
    async findByRoom(@Param('roomId') roomId: string) {
        return await this.service.findByRoom(roomId);
    }

    @Get('room/:roomId/total')
    async getTotalByRoom(@Param('roomId') roomId: string) {
        const total = await this.service.getTotalByRoom(roomId);
        return { total };
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return await this.service.findOne(id);
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() dto: any, @Request() req) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.service.update(id, dto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.EXTRA_CHARGE,
            details: { extraChargeId: id, updatedData: dto }
        });
        return result;
    }

    @Delete(':id')
    async delete(@Param('id') id: string, @Request() req) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        await this.service.delete(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.EXTRA_CHARGE,
            details: { extraChargeId: id }
        });
        return { message: 'Extra charge deleted successfully' };
    }
}
