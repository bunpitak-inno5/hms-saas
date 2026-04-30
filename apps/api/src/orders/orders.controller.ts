import { Controller, Post, Body, Get, Param, UseGuards, Request, Delete } from '@nestjs/common';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
    constructor(
        private readonly ordersService: OrdersService,
        private readonly auditLogService: AuditLogService
    ) { }

    @Post()
    async create(@Request() req, @Body() dto: any) {
        const hotelId = req.user.hotelId;
        const userId = req.user.userId || req.user.id || 'unknown-user';
        dto.createBy = userId;
        const result = await this.ordersService.createOrder(hotelId, dto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.BILLING,
            details: { hotelId, orderData: dto }
        });
        return result;
    }

    @Get('room/:roomId/unpaid')
    async getUnpaidByRoom(@Param('roomId') roomId: string) {
        return await this.ordersService.findUnpaidByRoom(roomId);
    }

    @Delete(':itemId')
    async deleteOrderItem(@Request() req, @Param('itemId') itemId: string) {
        const hotelId = req.user.hotelId;
        const userId = req.user.userId || req.user.id || 'unknown-user';
        const result = await this.ordersService.deleteOrderItem(hotelId, itemId, userId);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.BILLING,
            details: { hotelId, orderItemId: itemId }
        });
        return result;
    }
}
