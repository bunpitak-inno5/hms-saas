import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, CurrentUserPayload } from '../auth/decorators/current-user.decorator';
import {
    PageDto,
    BillingResponseDto,
    StayHistoryPageOptionsDto,
    VehicleOccupancyPageOptionsDto,
    VehicleOccupancyRowDto,
} from '../../../../packages/shared/src';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
    constructor(private readonly reportsService: ReportsService) { }

    @Get('stay-history')
    async getStayHistory(
        @CurrentUser() user: CurrentUserPayload,
        @Query() pageOptionsDto: StayHistoryPageOptionsDto,
    ): Promise<PageDto<BillingResponseDto>> {
        return this.reportsService.getStayHistory(user.hotelId!, pageOptionsDto);
    }

    @Get('vehicle-occupancy')
    async getVehicleOccupancy(
        @CurrentUser() user: CurrentUserPayload,
        @Query() pageOptionsDto: VehicleOccupancyPageOptionsDto,
    ): Promise<PageDto<VehicleOccupancyRowDto>> {
        return this.reportsService.getVehicleOccupancy(user.hotelId!, pageOptionsDto);
    }
}
