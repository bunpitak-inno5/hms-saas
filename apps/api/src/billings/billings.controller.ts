import { Controller, Get, Post, Body, Param, Query, UseGuards, Patch } from '@nestjs/common';
import { BillingsService } from './billings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, CurrentUserPayload } from '../auth/decorators/current-user.decorator';
import { UpdateBillingInfoDto } from '../../../../packages/shared/src/dto/checkouts/checkout.dto';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';

@Controller('billings')
@UseGuards(JwtAuthGuard)
export class BillingsController {
    constructor(
        private readonly service: BillingsService,
        private readonly auditLogService: AuditLogService,
    ) { }

    @Get()
    findAll(@CurrentUser('hotelId') hotelId: string) {
        return this.service.findAll(hotelId);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.service.findOne(id);
    }

    @Patch(':id/billing-info')
    updateBillingInfo(@Param('id') id: string, @Body() dto: UpdateBillingInfoDto) {
        return this.service.updateBillingInfo(id, dto);
    }

    @Post(':id/cancel')
    async cancelBilling(
        @Param('id') id: string,
        @CurrentUser() user: CurrentUserPayload,
    ) {
        const billing = await this.service.cancelBilling(id, user.id);
        
        // Create audit log
        await this.auditLogService.logAction({
            createdBy: user.id,
            type: 'update',
            feature: Feature.BILLING,
            details: {
                billingId: billing.id,
                action: 'cancel',
                guestName: billing.guestName,
                roomNumber: billing.roomNumber,
                totalAmount: billing.totalAmount,
                hotelId: billing.hotelId,
            }
        });

        return billing;
    }

    @Post(':id/restore')
    async restoreBilling(
        @Param('id') id: string,
        @CurrentUser() user: CurrentUserPayload,
    ) {
        const billing = await this.service.restoreBilling(id, user.id);
        
        // Create audit log
        await this.auditLogService.logAction({
            createdBy: user.id,
            type: 'update',
            feature: Feature.BILLING,
            details: {
                billingId: billing.id,
                action: 'restore',
                guestName: billing.guestName,
                roomNumber: billing.roomNumber,
                totalAmount: billing.totalAmount,
                hotelId: billing.hotelId,
            }
        });

        return billing;
    }
}
