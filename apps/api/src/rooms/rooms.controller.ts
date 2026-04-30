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
import { RoomsService, RoomWithGuestData } from './rooms.service';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from './../../../../packages/shared/src/enums/feature.enum';
import { CreateRoomDto, UpdateRoomDto } from '../../../../packages/shared/src/dto/rooms/room.dto';
import { IPaginationOptions } from '../common/interfaces/pagination.interface';
import { JwtAuthGuard } from 'src/auth/guards';

@Controller('rooms')
@UseGuards(JwtAuthGuard)
export class RoomsController {
    constructor(
        private readonly roomsService: RoomsService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    async create(@Body() createRoomDto: CreateRoomDto, @Req() req: any) {
        const userId = req.user?.id || 'unknown-user';
        const result = await this.roomsService.createRoom(createRoomDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.ROOM,
            details: { roomData: createRoomDto }
        });
        return result;
    }

    @Get()
    findAll(@Query() query: IPaginationOptions) {
        query.relations = ['roomType'];
        return this.roomsService.findAllWithGuests(query);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.roomsService.findOne(id);
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() updateRoomDto: UpdateRoomDto, @Req() req: any) {
        const userId = req.user?.id || 'unknown-user';
        const result = await this.roomsService.updateRoom(id, updateRoomDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.ROOM,
            details: { roomId: id, updatedData: updateRoomDto }
        });
        return result;
    }

    @Delete(':id')
    async remove(@Param('id') id: string, @Req() req: any) {
        const userId = req.user?.id || 'unknown-user';
        const result = await this.roomsService.softDelete(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.ROOM,
            details: { roomId: id }
        });
        return result;
    }

    @Post(':id/restore')
    restore(@Param('id') id: string) {
        return this.roomsService.restore(id);
    }

    @Get('hotel/:hotelId')
    findByHotel(@Param('hotelId') hotelId: string): Promise<RoomWithGuestData[]> {
        return this.roomsService.findByHotel(hotelId);
    }

    @Get('status/:status')
    findByStatus(@Param('status') status: string) {
        return this.roomsService.findByStatus(status);
    }

    @Get('hotel/:hotelId/floor/:floor')
    findByFloor(@Param('hotelId') hotelId: string, @Param('floor') floor: string) {
        return this.roomsService.findByFloor(hotelId, parseInt(floor));
    }
}