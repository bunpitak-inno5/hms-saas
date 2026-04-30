import { Controller, Get, Post, Body, Put, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { VendorsService } from './vendors.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, CurrentUserPayload } from '../auth/decorators/current-user.decorator';
import { PageOptionsDto, CreateVendorDto, UpdateVendorDto } from '../../../../packages/shared/src';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';

@Controller('vendors')
@UseGuards(JwtAuthGuard)
export class VendorsController {
    constructor(
        private readonly vendorsService: VendorsService,
        private readonly auditLogService: AuditLogService,
    ) { }

    @Get()
    async findWithPagination(
        @CurrentUser() user: CurrentUserPayload,
        @Query() pageOptionsDto: PageOptionsDto,
    ) {
        return this.vendorsService.findWithPagination(user.hotelId!, pageOptionsDto);
    }

    @Get('all')
    async getAll(@CurrentUser() user: CurrentUserPayload) {
        return this.vendorsService.findByHotel(user.hotelId!);
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.vendorsService.findOne(id);
    }

    @Post()
    async create(@CurrentUser() user: CurrentUserPayload, @Body() data: CreateVendorDto) {
        const result = await this.vendorsService.create({
            ...data,
            hotelId: user.hotelId
        });
        await this.auditLogService.logAction({
            createdBy: user.id,
            type: 'create',
            feature: Feature.VENDOR,
            details: { vendorData: data, hotelId: user.hotelId }
        });
        return result;
    }

    @Put(':id')
    async update(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string, @Body() data: UpdateVendorDto) {
        const result = await this.vendorsService.update(id, data);
        await this.auditLogService.logAction({
            createdBy: user.id,
            type: 'update',
            feature: Feature.VENDOR,
            details: { vendorId: id, updatedData: data, hotelId: user.hotelId }
        });
        return result;
    }

    @Delete(':id')
    async remove(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
        const result = await this.vendorsService.remove(id);
        await this.auditLogService.logAction({
            createdBy: user.id,
            type: 'delete',
            feature: Feature.VENDOR,
            details: { vendorId: id, hotelId: user.hotelId }
        });
        return result;
    }
}
