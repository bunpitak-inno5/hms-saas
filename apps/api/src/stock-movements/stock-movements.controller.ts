import { Controller, Get, Post, Body, Param, UseGuards, Query } from '@nestjs/common';
import { StockMovementsService } from './stock-movements.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, CurrentUserPayload } from '../auth/decorators/current-user.decorator';
import { PageOptionsDto, StockMovementType, StockMovementReason, AdjustStockDto, StockMovementPageOptionsDto } from '../../../../packages/shared/src';

@Controller('stock-movements')
@UseGuards(JwtAuthGuard)
export class StockMovementsController {
    constructor(private readonly stockMovementsService: StockMovementsService) { }

    @Get()
    async getAll(
        @CurrentUser() user: CurrentUserPayload,
        @Query() pageOptionsDto: StockMovementPageOptionsDto
    ) {
        return this.stockMovementsService.getStockMovements(user.hotelId!, pageOptionsDto);
    }

    @Get('product/:productId')
    async getProductHistory(
        @CurrentUser() user: CurrentUserPayload,
        @Param('productId') productId: string,
        @Query() pageOptionsDto: PageOptionsDto
    ) {
        return this.stockMovementsService.getProductHistory(user.hotelId!, productId, pageOptionsDto);
    }

    @Get('reference/:referenceId')
    async getByReference(
        @CurrentUser() user: CurrentUserPayload,
        @Param('referenceId') referenceId: string,
        @Query('type') type: string = 'TRANSACTION'
    ) {
        return this.stockMovementsService.findByReference(user.hotelId!, referenceId, type);
    }

    @Post('adjust')
    async adjustStock(
        @CurrentUser() user: CurrentUserPayload,
        @Body() dto: AdjustStockDto
    ) {
        return this.stockMovementsService.createMovement(user.hotelId!, {
            ...dto,
            createdById: user.id
        });
    }
}
