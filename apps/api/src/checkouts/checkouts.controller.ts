import { Controller, Post, Patch, Get, Delete, Param, Body, Req, Query, UseGuards } from '@nestjs/common';
import { CheckoutsService } from './checkouts.service';
import { Checkout } from './checkout.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { HousekeepingService } from 'src/housekeeping/housekeeping.service';
import { CreateCheckoutDto, UpdateChargesDto, ProcessPaymentDto, UpdateBillingInfoDto } from '../../../../packages/shared/src/dto/checkouts/checkout.dto';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from './../../../../packages/shared/src/enums/feature.enum';

@Controller('checkouts')
@UseGuards(JwtAuthGuard)
export class CheckoutsController {
    constructor(
        private readonly service: CheckoutsService,
        private readonly housekeepingService: HousekeepingService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Get()
    findAll(
        @Req() req: any,
        @Query('date') date?: string,
        @Query('status') status?: string,
        @Query('limit') limit?: string
    ) {
        const hotelId = req.user?.hotelId || 'default-hotel-id';
        return this.service.findAll(hotelId, {
            date,
            status,
            limit: limit ? parseInt(limit, 10) : undefined
        });
    }

    @Post()
    async startCheckout(@Req() req: any, @Body() dto: CreateCheckoutDto) {
        const hotelId = req.user?.hotelId || 'default-hotel-id';
        try {
            const checkout = await this.service.startCheckout(hotelId, dto);
            await this.auditLogService.logAction({
                createdBy: req.user?.userId || req.user?.id || 'unknown-user',
                type: 'create',
                feature: Feature.CHECKOUT,
                details: {
                    checkoutData: dto
                }
            });
            return checkout;
        } catch (error) {
            throw error;
        }
    }

    @Patch(':id/charges')
    async updateCharges(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: UpdateChargesDto
    ) {
        try {
            const updatedCheckout = await this.service.updateCharges(id, dto.charges);
            await this.auditLogService.logAction({
                createdBy: req.user?.userId || req.user?.id || 'unknown-user',
                type: 'update',
                feature: Feature.CHECKOUT,
                details: {
                    checkoutId: id,
                    updatedCharges: dto.charges
                }
            });
            return updatedCheckout;
        } catch (error) {
            throw error;
        }
    }

    @Patch(':id/billing-info')
    async updateBillingInfo(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: UpdateBillingInfoDto
    ) {
        try {
            const updatedCheckout = await this.service.updateBillingInfo(id, dto);
            await this.auditLogService.logAction({
                createdBy: req.user?.userId || req.user?.id || 'unknown-user',
                type: 'update',
                feature: Feature.CHECKOUT,
                details: {
                    checkoutId: id,
                    updatedBillingInfo: dto
                }
            });
            return updatedCheckout;
        } catch (error) {
            throw error;
        }
    }

    @Patch(':id/inspection')
    async recordInspection(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: { inspectionId: string; }
    ): Promise<Checkout> {
        try {
            const updatedCheckout = await this.service.recordInspection(id, dto.inspectionId);
            await this.auditLogService.logAction({
                createdBy: req.user?.userId || req.user?.id || 'unknown-user',
                type: 'update',
                feature: Feature.CHECKOUT,
                details: {
                    checkoutId: id,
                    inspectionId: dto.inspectionId
                }
            });
            return updatedCheckout;
        } catch (error) {
            throw error;
        }
    }

    @Patch(':id/payment')
    async processPayment(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: ProcessPaymentDto
    ) {
        try {
            const result = await this.service.processPayment(id, dto.amount, dto.method, dto.note, dto.receivedAmount, dto.changeAmount);
            await this.auditLogService.logAction({
                createdBy: req.user?.userId || req.user?.id || 'unknown-user',
                type: 'update',
                feature: Feature.CHECKOUT,
                details: {
                    checkoutId: id,
                    paymentDetails: dto
                }
            });
            return result;
        } catch (error) {
            throw error;
        }
    }

    @Patch(':id/checkout-date')
    async updateCheckoutDate(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: {
            checkOutDate: Date;
        }
    ) {
        try {
            const updatedCheckout = await this.service.updateCheckoutDate(id, dto.checkOutDate);
            await this.auditLogService.logAction({
                createdBy: req.user?.userId || req.user?.id || 'unknown-user',
                type: 'update',
                feature: Feature.CHECKOUT,
                details: {
                    checkoutId: id,
                    newCheckoutDate: dto.checkOutDate
                }
            });
            return updatedCheckout;
        } catch (error) {
            throw error;
        }
    }

    @Patch(':id/discount')
    async updateDiscount(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: { discount: number; }
    ) {
        try {
            const updatedCheckout = await this.service.updateDiscount(id, dto.discount);
            await this.auditLogService.logAction({
                createdBy: req.user?.userId || req.user?.id || 'unknown-user',
                type: 'update',
                feature: Feature.CHECKOUT,
                details: {
                    checkoutId: id,
                    newDiscount: dto.discount
                }
            });
            return updatedCheckout;
        } catch (error) {
            throw error;
        }
    }

    @Post(':id/complete')
    async completeCheckout(@Req() req: any, @Param('id') id: string) {
        try {
            const checkout = await this.service.findOne(id);
            await this.housekeepingService.create({
                hotelId: checkout.hotelId,
                roomId: checkout.roomId,
                status: 'pending',
                assignedToUserId: null,
                notes: '',
                task: 'cleaning',
                createdAt: new Date(),
            });

            await this.auditLogService.logAction({
                createdBy: req.user?.userId || req.user?.id || 'unknown-user',
                type: 'update',
                feature: Feature.CHECKOUT,
                details: {
                    checkoutId: id,
                    action: 'complete'
                }
            });
            return this.service.completeCheckout(id, req.user?.userId || req.user?.id);
        } catch (error) {
            throw error;
        }
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.service.findOne(id);
    }

    @Delete(':id')
    async cancelCheckout(
        @Req() req: any,
        @Param('id') id: string,
        @Body() body: { deleteItemIds?: string[]; }
    ) {
        const userId = req.user?.userId || req.user?.id || 'unknown-user';
        const result = await this.service.cancelCheckout(id, body.deleteItemIds, userId);

        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.CHECKOUT,
            details: {
                checkoutId: id,
                action: 'cancel',
                deletedItemIds: body.deleteItemIds || []
            }
        });
        return result;
    }

    @Get(':id/orders')
    getCheckoutOrders(@Param('id') id: string) {
        return this.service.getCheckoutOrders(id);
    }

    @Delete(':id/charges/:chargeId')
    async removeCharge(
        @Req() req: any,
        @Param('id') id: string,
        @Param('chargeId') chargeId: string
    ) {
        try {
            const userId = req.user?.userId || req.user?.id || 'unknown-user';
            const result = await this.service.removeCharge(id, chargeId, userId);
            await this.auditLogService.logAction({
                createdBy: userId,
                type: 'update',
                feature: Feature.CHECKOUT,
                details: {
                    checkoutId: id,
                    removedChargeId: chargeId
                }
            });
            return result;
        } catch (error) {
            throw error;
        }
    }
}
