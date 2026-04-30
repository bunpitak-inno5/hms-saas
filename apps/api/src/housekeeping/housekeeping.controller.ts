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
import { HousekeepingService } from './housekeeping.service';
import { CreateHousekeepingDto, HousekeepingCriteriaDto, UpdateHousekeepingDto } from '../../../../packages/shared/src/dto/housekeeping/housekeeping.dto';
import { IPaginationOptions } from '../common/interfaces/pagination.interface';
import { RoomsService } from 'src/rooms/rooms.service';
import { JwtAuthGuard } from 'src/auth/guards';

@Controller('housekeeping')
@UseGuards(JwtAuthGuard)
export class HousekeepingController {
    constructor(
        private readonly housekeepingService: HousekeepingService,
        private readonly roomsService: RoomsService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    async create(@Body() createHousekeepingDto: CreateHousekeepingDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        await this.roomsService.updateRoomCleanStatus(createHousekeepingDto.roomId, 'dirty');
        const result = await this.housekeepingService.createHousekeeping(createHousekeepingDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.HOUSEKEEPING,
            details: { housekeepingData: createHousekeepingDto }
        });
        return result;
    }

    @Get()
    findAll(@Query() query: IPaginationOptions) {
        return this.housekeepingService.findAll(query);
    }

    @Get('statistics')
    getStatistics() {
        return this.housekeepingService.getStatistics();
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.housekeepingService.findOne(id);
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() updateHousekeepingDto: UpdateHousekeepingDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';

        // Status-only updates from clients may omit roomId; resolve it from the existing task.
        const roomId = updateHousekeepingDto.roomId ?? (await this.housekeepingService.findOne(id))?.roomId;

        if (roomId) {
            if (updateHousekeepingDto.status === 'completed' || updateHousekeepingDto.status === 'cancelled') {
                await this.roomsService.updateRoomCleanStatus(roomId, 'clean');
            } else if (updateHousekeepingDto.status === 'pending') {
                await this.roomsService.updateRoomCleanStatus(roomId, 'dirty');
            } else if (updateHousekeepingDto.status === 'in_progress') {
                await this.roomsService.updateRoomCleanStatus(roomId, 'cleaning');
            }
        }
        const result = await this.housekeepingService.updateHousekeeping(id, updateHousekeepingDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.HOUSEKEEPING,
            details: { housekeepingId: id, updatedData: updateHousekeepingDto }
        });
        return result;
    }

    @Delete(':id')
    async remove(@Param('id') id: string, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        await this.housekeepingService.remove(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.HOUSEKEEPING,
            details: { housekeepingId: id }
        });
    }

    @Get('room/:roomId')
    findByRoom(@Param('roomId') roomId: string) {
        return this.housekeepingService.findByRoom(roomId);
    }

    @Get('status/:status')
    findByStatus(@Param('status') status: string) {
        return this.housekeepingService.findByStatus(status);
    }

    @Get('user/:assignedToUserId')
    findByAssignedUser(@Param('assignedToUserId') assignedToUserId: string) {
        return this.housekeepingService.findByAssignedUser(assignedToUserId);
    }

    @Post('criteria')
    findByCriteria(@Body() housekeepingCriteriaDto: HousekeepingCriteriaDto) {
        return this.housekeepingService.findByCriteria(housekeepingCriteriaDto);
    }
}