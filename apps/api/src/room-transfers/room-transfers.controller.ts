import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    UseGuards,
    Request,
    Query,
} from '@nestjs/common';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';
import { RoomTransfersService } from './room-transfers.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RoomTransferPageOptionsDto } from '../../../../packages/shared/src';

@Controller('room-transfers')
@UseGuards(JwtAuthGuard)
export class RoomTransfersController {
    constructor(
        private readonly roomTransfersService: RoomTransfersService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    async create(@Body() createDto: any, @Request() req) {
        const userId = req.user.userId || req.user.id || 'unknown-user';
        const transfer = await this.roomTransfersService.create(createDto, userId);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.ROOM_TRANSFER,
            details: { transferData: createDto }
        });
        return this.mapToResponse(transfer);
    }

    @Get('stats')
    async getStats(
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string,
    ) {
        return this.roomTransfersService.getStats(startDate, endDate);
    }

    @Get()
    async findAll(@Query() pageOptionsDto: RoomTransferPageOptionsDto) {
        const transfersPage = await this.roomTransfersService.findAll(pageOptionsDto);

        // Map entities to response DTOs
        const mappedEntities = transfersPage.data.map(transfer => this.mapToResponse(transfer));

        // Return new PageDto with mapped entities
        return {
            ...transfersPage,
            data: mappedEntities
        };
    }


    @Get(':id')
    async findOne(@Param('id') id: string) {
        const transfer = await this.roomTransfersService.findOne(id);
        return this.mapToResponse(transfer);
    }

    @Patch(':id/approve')
    async approve(@Param('id') id: string, @Request() req) {
        try {
            const userId = req.user.userId || req.user.id || 'unknown-user';
            const transfer = await this.roomTransfersService.approve(id, userId);
            await this.auditLogService.logAction({
                createdBy: userId,
                type: 'update',
                feature: Feature.ROOM_TRANSFER,
                details: { transferId: id, action: 'approve' }
            });
            return this.mapToResponse(transfer);
        } catch (error) {
            throw error;
        }
    }

    @Patch(':id/reject')
    async reject(@Param('id') id: string, @Request() req) {
        const userId = req.user.userId || req.user.id || 'unknown-user';
        const transfer = await this.roomTransfersService.reject(id, userId);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.ROOM_TRANSFER,
            details: { transferId: id, action: 'reject' }
        });
        return this.mapToResponse(transfer);
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() updateDto: any, @Request() req) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const transfer = await this.roomTransfersService.update(id, updateDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.ROOM_TRANSFER,
            details: { transferId: id, updatedData: updateDto }
        });
        return this.mapToResponse(transfer);
    }

    @Delete(':id')
    async remove(@Param('id') id: string, @Request() req): Promise<void> {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        await this.roomTransfersService.remove(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.ROOM_TRANSFER,
            details: { transferId: id }
        });
    }

    private mapToResponse(transfer: any) {
        return {
            id: transfer.id,
            fromRoomId: transfer.fromRoomId,
            toRoomId: transfer.toRoomId,
            guestName: transfer.guestName,
            guestPhone: transfer.guestPhone,
            reason: transfer.reason,
            createHousekeepingTask: transfer.createHousekeepingTask,
            status: transfer.status,
            requestedByUserId: transfer.requestedByUserId,
            approvedByUserId: transfer.approvedByUserId,
            createdAt: transfer.createdAt,
            updatedAt: transfer.updatedAt,
            completedAt: transfer.completedAt,
            fromRoom: transfer.fromRoom ? {
                id: transfer.fromRoom.id,
                roomNumber: transfer.fromRoom.number,
                floor: transfer.fromRoom.floor,
                roomType: transfer.fromRoom.roomType ? {
                    name: transfer.fromRoom.roomType.name,
                } : undefined,
            } : undefined,
            toRoom: transfer.toRoom ? {
                id: transfer.toRoom.id,
                roomNumber: transfer.toRoom.number,
                floor: transfer.toRoom.floor,
                roomType: transfer.toRoom.roomType ? {
                    name: transfer.toRoom.roomType.name,
                } : undefined,
            } : undefined,
            requestedBy: transfer.requestedBy ? {
                id: transfer.requestedBy.id,
                name: transfer.requestedBy.name,
            } : undefined,
            approvedBy: transfer.approvedBy ? {
                id: transfer.approvedBy.id,
                name: transfer.approvedBy.name,
            } : undefined,
        };
    }
}
