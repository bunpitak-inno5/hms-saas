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
    UseGuards,
} from '@nestjs/common';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReservationsService } from './reservations.service';
import { Hotel } from '../hotels/hotel.entity';
import { CreateReservationDto, UpdateReservationDto } from '../../../../packages/shared/src/dto/reservations/reservation.dto';
import { ReservationPageOptionsDto } from '../../../../packages/shared/src/dto/reservations/reservation-page-options.dto';
import { applyHotelCheckinTime, applyHotelCheckoutTime } from '../common/utils/hotelTimeHelper';
import { JwtAuthGuard } from 'src/auth/guards';

@Controller('reservations')
@UseGuards(JwtAuthGuard)
export class ReservationsController {
    constructor(
        private readonly reservationsService: ReservationsService,
        @InjectRepository(Hotel)
        private readonly hotelRepository: Repository<Hotel>,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    async create(@Body() createReservationDto: CreateReservationDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.reservationsService.createReservation(createReservationDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.RESERVATION,
            details: { reservationData: createReservationDto }
        });
        return result;
    }

    @Get()
    findAll(@Query() pageOptionsDto: ReservationPageOptionsDto) {
        return this.reservationsService.findAllReservations(pageOptionsDto);
    }

    @Get('stats')
    getStats(
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string,
    ) {
        return this.reservationsService.getStats(startDate, endDate);
    }

    @Get('available-rooms')
    async getAvailableRooms(
        @Query('arrivalDate') arrivalDate: string,
        @Query('departureDate') departureDate: string,
        @Query('billingType') billingType: string,
        @Query('checkinTime') checkinTime?: string,
        @Query('checkoutTime') checkoutTime?: string,
        @Query('hours') hours?: string,
        @Query('hotelId') hotelId?: string,
        @Query('excludeReservationId') excludeReservationId?: string,
    ) {
        // Get hotel settings for default times
        const hotel = await this.hotelRepository.findOne({ where: {} });
        const hotelCheckinTime = hotel?.checkinTime || '14:00:00';
        const hotelCheckoutTime = hotel?.checkoutTime || '12:00:00';
        const hotelTimezone = hotel?.timezone || 'Asia/Bangkok';

        // Calculate checkinTime and checkoutTime based on billingType
        let finalCheckinTime: Date;
        let finalCheckoutTime: Date;

        if (billingType === 'daily') {
            // Daily: hotel's default times
            finalCheckinTime = new Date(arrivalDate);
            applyHotelCheckinTime(finalCheckinTime, hotelCheckinTime, hotelTimezone);

            finalCheckoutTime = new Date(departureDate);
            applyHotelCheckoutTime(finalCheckoutTime, hotelCheckoutTime, hotelTimezone);
        } else if (billingType === 'hourly' || billingType === 'temporary') {
            // Hourly/Temporary: use provided times or calculate from hours
            if (checkinTime && checkoutTime) {
                finalCheckinTime = new Date(checkinTime);
                finalCheckoutTime = new Date(checkoutTime);
            } else if (hours) {
                finalCheckinTime = new Date(arrivalDate);
                const hoursNum = parseInt(hours);
                finalCheckoutTime = new Date(finalCheckinTime.getTime() + hoursNum * 60 * 60 * 1000);
            } else {
                // Default hourly: now + 3 hours
                finalCheckinTime = new Date();
                finalCheckoutTime = new Date(finalCheckinTime.getTime() + 3 * 60 * 60 * 1000);
            }
        } else {
            // Fallback to daily
            finalCheckinTime = new Date(arrivalDate);
            applyHotelCheckinTime(finalCheckinTime, hotelCheckinTime, hotelTimezone);

            finalCheckoutTime = new Date(departureDate);
            applyHotelCheckoutTime(finalCheckoutTime, hotelCheckoutTime, hotelTimezone);
        }

        return this.reservationsService.getAvailableRooms(
            finalCheckinTime,
            finalCheckoutTime,
            hotelId,
            excludeReservationId
        );
    }

    @Get('check-availability/:roomId')
    async checkRoomAvailability(
        @Param('roomId') roomId: string,
        @Query('checkinTime') checkinTime: string,
        @Query('checkoutTime') checkoutTime: string,
        @Query('excludeReservationId') excludeReservationId?: string,
    ) {
        const isAvailable = await this.reservationsService.isRoomAvailable(
            roomId,
            new Date(checkinTime),
            new Date(checkoutTime),
            excludeReservationId
        );
        return { roomId, checkinTime, checkoutTime, isAvailable };
    }

    @Get('hotel/:hotelId')
    findByHotel(@Param('hotelId') hotelId: string) {
        return this.reservationsService.findByHotel(hotelId);
    }

    @Get('status/:status')
    findByStatus(@Param('status') status: string) {
        return this.reservationsService.findByStatus(status);
    }

    @Get('room/:roomId')
    findByRoom(@Param('roomId') roomId: string) {
        return this.reservationsService.findByRoom(roomId);
    }

    @Get('guest/:guestId')
    findByGuest(@Param('guestId') guestId: string) {
        return this.reservationsService.findByGuest(guestId);
    }

    @Get('date-range/:startDate/:endDate')
    findByDateRange(@Param('startDate') startDate: string, @Param('endDate') endDate: string) {
        return this.reservationsService.findByDateRange(new Date(startDate), new Date(endDate));
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.reservationsService.findOne(id);
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() updateReservationDto: UpdateReservationDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.reservationsService.updateReservation(id, updateReservationDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.RESERVATION,
            details: { reservationId: id, updatedData: updateReservationDto }
        });
        return result;
    }

    @Delete(':id')
    async remove(@Param('id') id: string, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.reservationsService.remove(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.RESERVATION,
            details: { reservationId: id }
        });
        return result;
    }
}