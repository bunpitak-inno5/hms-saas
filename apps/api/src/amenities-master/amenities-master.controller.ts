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
    Request,
    UseGuards
} from '@nestjs/common';
import { AmenitiesMasterService } from './amenities-master.service';
import {
    CreateAmenityMasterDto,
    UpdateAmenityMasterDto,
    AmenityMasterPageOptionsDto
} from '../../../../packages/shared/src';
import { JwtAuthGuard, RolesGuard } from 'src/auth/guards';
import { AuditLogService } from '../audit-logs/audit-log.service';

@Controller('amenities-master')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AmenitiesMasterController {
    constructor(
        private readonly amenitiesMasterService: AmenitiesMasterService,
        private readonly auditLogService: AuditLogService

    ) { }

    @Post()
    async create(@Request() req, @Body() createAmenityMasterDto: CreateAmenityMasterDto) {
        // return this.amenitiesMasterService.createAmenityMaster(createAmenityMasterDto);
        try {
            const createdAmenity = await this.amenitiesMasterService.createAmenityMaster(createAmenityMasterDto);
            await this.auditLogService.logAction({
                createdBy: req.user?.id || 'unknown-user',
                type: 'create',
                feature: Feature.AMENITIES_MASTER,
                details: {
                    amenityData: createAmenityMasterDto
                }
            });
            return createdAmenity;
        } catch (error) {
            throw error;
        }
    }

    @Get()
    findAll(@Query() pageOptionsDto: AmenityMasterPageOptionsDto) {
        return this.amenitiesMasterService.findWithPageDto(pageOptionsDto);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.amenitiesMasterService.findOne(id);
    }

    @Patch(':id')
    async update(@Request() req, @Param('id') id: string, @Body() updateAmenityMasterDto: UpdateAmenityMasterDto) {
        try {
            const updatedAmenity = await this.amenitiesMasterService.updateAmenityMaster(id, updateAmenityMasterDto);
            await this.auditLogService.logAction({
                createdBy: req.user?.id || 'unknown-user',
                type: 'update',
                feature: Feature.AMENITIES_MASTER,
                details: {
                    amenityId: id,
                    updatedData: updateAmenityMasterDto
                }
            });
            return updatedAmenity;
        } catch (error) {
            throw error;
        }
    }

    @Delete(':id')
    async remove(@Request() req, @Param('id') id: string) {
        try {
            const removedAmenity = await this.amenitiesMasterService.remove(id);
            await this.auditLogService.logAction({
                createdBy: req.user?.id || 'unknown-user',
                type: 'delete',
                feature: Feature.AMENITIES_MASTER,
                details: {
                    amenityId: id
                }
            });
            return removedAmenity;
        } catch (error) {
            throw error;
        }
    }

    @Get('hotel/:hotelId')
    findByHotel(@Param('hotelId') hotelId: string) {
        return this.amenitiesMasterService.findByHotel(hotelId);
    }

    @Get('code/:code')
    findByCode(@Param('code') code: string) {
        return this.amenitiesMasterService.findByCode(code);
    }
}
