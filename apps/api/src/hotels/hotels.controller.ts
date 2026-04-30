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
import { HotelsService } from './hotels.service';
import { CreateHotelDto, UpdateHotelDto } from '../../../../packages/shared/src/dto/hotels/hotel.dto';
import { IPaginationOptions } from '../common/interfaces/pagination.interface';
import { JwtAuthGuard } from 'src/auth/guards';

@Controller('hotels')
export class HotelsController {
    constructor(
        private readonly hotelsService: HotelsService,
        private readonly auditLogService: AuditLogService
    ) { }

    @UseGuards(JwtAuthGuard)
    @Post()
    async create(@Body() createHotelDto: CreateHotelDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.hotelsService.createHotel(createHotelDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.HOTEL,
            details: { hotelData: createHotelDto }
        });
        return result;
    }

    @Get()
    findAll(@Query() query: IPaginationOptions) {
        return this.hotelsService.findAll(query);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.hotelsService.findOne(id);
    }

    @UseGuards(JwtAuthGuard)
    @Patch(':id')
    async update(@Param('id') id: string, @Body() updateHotelDto: UpdateHotelDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.hotelsService.updateHotel(id, updateHotelDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.HOTEL,
            details: { hotelId: id, updatedData: updateHotelDto }
        });
        return result;
    }

    @UseGuards(JwtAuthGuard)
    @Delete(':id')
    async remove(@Param('id') id: string, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        await this.hotelsService.remove(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.HOTEL,
            details: { hotelId: id }
        });
    }

    @Get('code/:code')
    findByCode(@Param('code') code: string) {
        return this.hotelsService.findByCode(code);
    }
}