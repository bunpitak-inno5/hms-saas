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
import { RoomInspectionsService } from './room-inspections.service';
import { CreateRoomInspectionDto, CompleteRoomInspectionDto } from '../../../../packages/shared/src/dto/room-inspections/room-inspection.dto';
import { IPaginationOptions } from '../common/interfaces/pagination.interface';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('room-inspections')
@UseGuards(JwtAuthGuard)
export class RoomInspectionsController {
    constructor(
        private readonly roomInspectionsService: RoomInspectionsService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    async create(@Req() req: any, @Body() createRoomInspectionDto: CreateRoomInspectionDto) {
        const hotelId = req.user?.hotelId || 'default-hotel-id';
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.roomInspectionsService.createInspection(hotelId, createRoomInspectionDto.roomId);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.ROOM_INSPECTION,
            details: { hotelId, roomId: createRoomInspectionDto.roomId }
        });
        return result;
    }

    @Get()
    findAll(@Query() query: IPaginationOptions) {
        return this.roomInspectionsService.findAll(query);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.roomInspectionsService.findOne(id);
    }

    @Patch(':id/complete')
    async complete(@Param('id') id: string, @Body() dto: CompleteRoomInspectionDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || dto.inspectedByUserId || 'unknown-user';
        const result = await this.roomInspectionsService.completeInspection(id, dto.inspectedByUserId, {
            status: dto.status,
            damageItems: dto.damageItems,
            minibarItems: dto.minibarItems,
            notes: dto.notes,
        });
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.ROOM_INSPECTION,
            details: { inspectionId: id, status: dto.status, damageItems: dto.damageItems, minibarItems: dto.minibarItems, notes: dto.notes }
        });
        return result;
    }

    @Delete(':id')
    async remove(@Param('id') id: string, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.roomInspectionsService.remove(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.ROOM_INSPECTION,
            details: { inspectionId: id }
        });
        return result;
    }

    @Get('room/:roomId')
    findByRoom(@Param('roomId') roomId: string) {
        return this.roomInspectionsService.findByRoom(roomId);
    }

    @Get('status/:status')
    findByStatus(@Param('status') status: string) {
        return this.roomInspectionsService.findByStatus(status);
    }

    @Get('inspector/:inspectedByUserId')
    findByInspector(@Param('inspectedByUserId') inspectedByUserId: string) {
        return this.roomInspectionsService.findByInspector(inspectedByUserId);
    }
}