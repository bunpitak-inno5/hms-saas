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
import { CheckinsService } from './checkins.service';
import { CreateCheckinDto, UpdateCheckinDto, AuthenticatedRequest } from '../../../../packages/shared/src';
import { IPaginationOptions } from '../common/interfaces/pagination.interface';
import { GuestsService } from 'src/guests/guests.service';
import { JwtAuthGuard } from 'src/auth/guards';
import { RoomsService } from 'src/rooms/rooms.service';
import { Feature } from './../../../../packages/shared/src/enums/feature.enum';
import { AuditLogService } from '../audit-logs/audit-log.service';

@UseGuards(JwtAuthGuard)
@Controller('checkins')
export class CheckinsController {
    constructor(
        private readonly checkinsService: CheckinsService,
        private readonly guestsService: GuestsService,
        private readonly roomsService: RoomsService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    async create(@Body() createCheckinDto: CreateCheckinDto, @Request() req: AuthenticatedRequest) {
        try {
            let guestId = createCheckinDto.guestId;

            if (!guestId) {
                const newGuest = await this.guestsService.create({
                    hotelId: req.user.hotelId || req.hotelId || '',
                    name: createCheckinDto.guestName || 'Walk-in Guest',
                    phone: createCheckinDto.guestPhone,
                    email: createCheckinDto.guestEmail,
                    citizenId: createCheckinDto.citizenId || createCheckinDto.guestIdCard,
                    companyName: createCheckinDto.companyName,
                    taxId: createCheckinDto.taxId,
                    address: createCheckinDto.address,
                    subDistrict: createCheckinDto.subDistrict,
                    district: createCheckinDto.district,
                    province: createCheckinDto.province,
                    zipCode: createCheckinDto.zipCode,
                    isTaxInvoiceRequired: createCheckinDto.isTaxInvoiceRequired,
                    createdAt: new Date(),
                });
                guestId = newGuest.id;
            } else {
                await this.guestsService.update(guestId, {
                    name: createCheckinDto.guestName,
                    phone: createCheckinDto.guestPhone,
                    email: createCheckinDto.guestEmail,
                    citizenId: createCheckinDto.citizenId || createCheckinDto.guestIdCard,
                    companyName: createCheckinDto.companyName,
                    taxId: createCheckinDto.taxId,
                    address: createCheckinDto.address,
                    subDistrict: createCheckinDto.subDistrict,
                    district: createCheckinDto.district,
                    province: createCheckinDto.province,
                    zipCode: createCheckinDto.zipCode,
                    isTaxInvoiceRequired: createCheckinDto.isTaxInvoiceRequired,
                });
            }

            const [checkin] = await Promise.all([
                this.checkinsService.createCheckin({
                    ...createCheckinDto,
                    hotelId: req.user.hotelId || req.hotelId || '',
                    guestId,
                    createdAt: new Date(),
                    reservationId: createCheckinDto.reservationId && createCheckinDto.reservationId !== '' ? createCheckinDto.reservationId : null,
                }),
                this.roomsService.updateRoomStatus(createCheckinDto.roomId, 'occupied'),

            ]);

            await this.auditLogService.logAction({
                createdBy: req.user?.id || 'unknown-user',
                type: 'create',
                feature: Feature.CHECKIN,
                details: {
                    checkinData: createCheckinDto
                }
            });

            return checkin;
        } catch (error) {
            throw error;
        }
    }

    @Get()
    findAll(@Query() query: IPaginationOptions) {
        return this.checkinsService.findAll(query);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.checkinsService.findOne(id);
    }

    @Patch(':id')
    async update(@Request() req: AuthenticatedRequest, @Param('id') id: string, @Body() updateCheckinDto: UpdateCheckinDto) {
        try {
            const updatedCheckin = await this.checkinsService.updateCheckin(id, updateCheckinDto);
            await this.auditLogService.logAction({
                createdBy: req.user?.id || 'unknown-user',
                type: 'update',
                feature: Feature.CHECKIN,
                details: {
                    checkinId: id,
                    updatedData: updateCheckinDto
                }
            });
            return updatedCheckin;
        } catch (error) {
            throw error;
        }
    }

    @Patch('cancel/:id')
    async cancel(@Request() req: AuthenticatedRequest, @Param('id') id: string) {
        try {
            await this.checkinsService.cancelCheckin(id);
            await this.auditLogService.logAction({
                createdBy: req.user?.id || 'unknown-user',
                type: 'update',
                feature: Feature.CHECKIN,
                details: {
                    checkinId: id,
                    description: 'cancel checkin'
                }
            });
            return { message: 'Check-in cancelled successfully' };
        } catch (error) {
            throw error;
        }
    }

    @Delete(':id')
    async remove(@Request() req: AuthenticatedRequest, @Param('id') id: string) {
        try {
            const removedCheckin = await this.checkinsService.remove(id);
            await this.auditLogService.logAction({
                createdBy: req.user?.id || 'unknown-user',
                type: 'delete',
                feature: Feature.CHECKIN,
                details: {
                    checkinId: id
                }
            });
            return removedCheckin;
        } catch (error) {
            throw error;
        }
    }

    @Get('reservation/:reservationId')
    findByReservation(@Param('reservationId') reservationId: string) {
        return this.checkinsService.findByReservation(reservationId);
    }

    @Get('guest/:guestId')
    findByGuest(@Param('guestId') guestId: string) {
        return this.checkinsService.findByGuest(guestId);
    }

    @Get('room/:roomId')
    findByRoom(@Param('roomId') roomId: string) {
        return this.checkinsService.findByRoom(roomId);
    }
}