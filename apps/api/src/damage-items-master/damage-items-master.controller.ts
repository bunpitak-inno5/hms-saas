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
    HttpCode,
    HttpStatus,
    UseGuards,
} from '@nestjs/common';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';
import { DamageItemsMasterService } from './damage-items-master.service';
import { CreateDamageItemMasterDto, UpdateDamageItemMasterDto } from '../../../../packages/shared/src/dto/damage-items-master/damage-item-master.dto';
import { IPaginationOptions } from '../common/interfaces/pagination.interface';
import { JwtAuthGuard } from 'src/auth/guards';
import { DamageItemMasterPageOptionsDto } from '../../../../packages/shared/src/dto/damage-items-master/damage-item-master-page-options.dto';

@Controller('damage-items-master')
@UseGuards(JwtAuthGuard)
export class DamageItemsMasterController {
    constructor(
        private readonly damageItemsMasterService: DamageItemsMasterService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    async create(@Body() createDamageItemMasterDto: CreateDamageItemMasterDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.damageItemsMasterService.createDamageItemMaster(createDamageItemMasterDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.DAMAGE_ITEMS_MASTER,
            details: { damageItemData: createDamageItemMasterDto }
        });
        return result;
    }

    @Get()
    findAll(@Query() pageOptionsDto: DamageItemMasterPageOptionsDto) {
        return this.damageItemsMasterService.findWithPageDto(pageOptionsDto);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.damageItemsMasterService.findOne(id);
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() updateDamageItemMasterDto: UpdateDamageItemMasterDto, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.damageItemsMasterService.updateDamageItemMaster(id, updateDamageItemMasterDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.DAMAGE_ITEMS_MASTER,
            details: { damageItemId: id, updatedData: updateDamageItemMasterDto }
        });
        return result;
    }

    @Delete(':id')
    async remove(@Param('id') id: string, @Req() req: any) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        await this.damageItemsMasterService.remove(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.DAMAGE_ITEMS_MASTER,
            details: { damageItemId: id }
        });
    }

    @Get('hotel/:hotelId')
    findByHotel(@Param('hotelId') hotelId: string) {
        return this.damageItemsMasterService.findByHotel(hotelId);
    }

    @Get('code/:code')
    findByCode(@Param('code') code: string) {
        return this.damageItemsMasterService.findByCode(code);
    }
}