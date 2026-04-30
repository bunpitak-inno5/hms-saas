import { Feature } from './../../../../packages/shared/src/enums/feature.enum';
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
    Request
} from '@nestjs/common';
import { RoomTypesService } from './room-types.service';
import { CreateRoomTypeDto, UpdateRoomTypeDto } from '../../../../packages/shared/src/dto/room-types/room-type.dto';
import { PageOptionsDto, RoomTypePageOptionsDto } from '../../../../packages/shared/src';
import { GuestsService } from 'src/guests/guests.service';
import { JwtAuthGuard } from 'src/auth/guards';
import { AuthenticatedRequest } from '../../../../packages/shared/src';
import { AuditLogService } from '../audit-logs/audit-log.service';

@UseGuards(JwtAuthGuard)
@Controller('room-types')
export class RoomTypesController {
    constructor(
        private readonly roomTypesService: RoomTypesService,
        private readonly auditLogService: AuditLogService

    ) { }

    @Post()
    async create(@Body() createRoomTypeDto: CreateRoomTypeDto, @Request() req: AuthenticatedRequest) {
        const userId = req.user?.id || 'unknown-user';
        const result = await this.roomTypesService.createRoomType({ ...createRoomTypeDto, hotelId: req.user.hotelId || req.hotelId || '', });
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.ROOM_TYPE,
            details: { roomTypeData: createRoomTypeDto }
        });
        return result;
    }

    @Get()
    findAll(@Query() query: RoomTypePageOptionsDto) {
        return this.roomTypesService.findWithPageDto(query);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.roomTypesService.findOne(id);
    }

    @Patch(':id')
    async update(@Request() req: AuthenticatedRequest, @Param('id') id: string, @Body() updateRoomTypeDto: UpdateRoomTypeDto) {
        const userId = req.user?.id || 'unknown-user';
        const result = await this.roomTypesService.updateRoomType(id, updateRoomTypeDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.ROOM_TYPE,
            details: { roomTypeId: id, updatedData: updateRoomTypeDto }
        });
        return result;
    }

    @Delete(':id')
    async remove(@Request() req: AuthenticatedRequest, @Param('id') id: string) {
        const userId = req.user?.id || 'unknown-user';
        const result = await this.roomTypesService.remove(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.ROOM_TYPE,
            details: { roomTypeId: id }
        });
        return result;
    }

    @Get('hotel/:hotelId')
    findByHotel(@Param('hotelId') hotelId: string) {
        return this.roomTypesService.findByHotel(hotelId);
    }

    @Get('code/:code')
    findByCode(@Param('code') code: string) {
        return this.roomTypesService.findByCode(code);
    }
}