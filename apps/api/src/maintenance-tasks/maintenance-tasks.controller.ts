import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    Req,
    UseGuards
} from '@nestjs/common';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';
import { MaintenanceTasksService } from './maintenance-tasks.service';
import { CreateMaintenanceTaskDto, UpdateMaintenanceTaskDto, MaintenanceTaskCriteriaDto } from '../../../../packages/shared/src/dto/maintenance-tasks/maintenance-task.dto';
import { IPaginationOptions } from '../common/interfaces/pagination.interface';
import { JwtAuthGuard } from 'src/auth/guards';

@Controller('maintenance-tasks')
@UseGuards(JwtAuthGuard)
export class MaintenanceTasksController {
    constructor(
        private readonly maintenanceTasksService: MaintenanceTasksService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    async create(@Body() createDto: CreateMaintenanceTaskDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.maintenanceTasksService.createMaintenanceTask(createDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.MAINTENANCE_TASK,
            details: { maintenanceTaskData: createDto }
        });
        return result;
    }

    @Get()
    findAll(@Query() query: IPaginationOptions) {
        query.relations = ['hotel', 'room', 'assignedToUser'];
        return this.maintenanceTasksService.findAll(query);
    }

    @Get('statistics/:hotelId')
    getStatistics(@Param('hotelId') hotelId: string) {
        return this.maintenanceTasksService.getStatistics(hotelId);
    }

    @Get('hotel/:hotelId')
    findByHotel(@Param('hotelId') hotelId: string) {
        return this.maintenanceTasksService.findByHotel(hotelId);
    }

    @Get('room/:roomId')
    findByRoom(@Param('roomId') roomId: string) {
        return this.maintenanceTasksService.findByRoom(roomId);
    }

    @Get('status/:status')
    findByStatus(@Param('status') status: string) {
        return this.maintenanceTasksService.findByStatus(status);
    }

    @Get('priority/:priority')
    findByPriority(@Param('priority') priority: string) {
        return this.maintenanceTasksService.findByPriority(priority);
    }

    @Get('user/:assignedToUserId')
    findByAssignedUser(@Param('assignedToUserId') assignedToUserId: string) {
        return this.maintenanceTasksService.findByAssignedUser(assignedToUserId);
    }

    @Get('damage-report/:damageReportId')
    findByDamageReport(@Param('damageReportId') damageReportId: string) {
        return this.maintenanceTasksService.findByDamageReport(damageReportId);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.maintenanceTasksService.findOne(id);
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() updateDto: UpdateMaintenanceTaskDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.maintenanceTasksService.updateMaintenanceTask(id, updateDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.MAINTENANCE_TASK,
            details: { maintenanceTaskId: id, updatedData: updateDto }
        });
        return result;
    }

    @Patch(':id/assign')
    assignTask(@Param('id') id: string, @Body('assignedToUserId') assignedToUserId: string) {
        return this.maintenanceTasksService.assignTask(id, assignedToUserId);
    }

    @Patch(':id/complete')
    completeTask(
        @Req() req: any,
        @Param('id') id: string,
        @Body('actualCost') actualCost?: number,
        @Body('notes') notes?: string
    ) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = this.maintenanceTasksService.completeTask(id, actualCost, notes);
        this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.MAINTENANCE_TASK,
            details: { maintenanceTaskId: id, actualCost, notes }
        });
        return result;
    }

    @Delete(':id')
    async remove(@Param('id') id: string, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        await this.maintenanceTasksService.remove(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.MAINTENANCE_TASK,
            details: { maintenanceTaskId: id }
        });
    }

    @Post('criteria')
    findByCriteria(@Body() criteriaDto: MaintenanceTaskCriteriaDto) {
        return this.maintenanceTasksService.findByCriteria(criteriaDto);
    }
}
