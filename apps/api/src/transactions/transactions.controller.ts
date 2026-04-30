import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, CurrentUserPayload } from '../auth/decorators/current-user.decorator';
import {
    CreateTransactionDto,
    TransactionPageOptionsDto,
    RevenueReportQueryDto,
    RevenueReportResponseDto
} from '../../../../packages/shared/src';

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
    constructor(private readonly transactionsService: TransactionsService) { }

    @Get()
    async findWithPagination(
        @CurrentUser() user: CurrentUserPayload,
        @Query() pageOptionsDto: TransactionPageOptionsDto,
    ) {
        return this.transactionsService.findWithPagination(user.hotelId!, pageOptionsDto);
    }

    @Get('all')
    async getAll(@CurrentUser() user: CurrentUserPayload) {
        return this.transactionsService.getAllTransactions();
    }

    @Get('summary')
    async getSummary(
        @CurrentUser() user: CurrentUserPayload,
        @Query('startDate') startDate: string,
        @Query('endDate') endDate: string,
    ) {
        return this.transactionsService.getSummary(user.hotelId!, startDate, endDate);
    }

    @Get('reports/revenue')
    async getRevenueReport(
        @CurrentUser() user: CurrentUserPayload,
        @Query() query: RevenueReportQueryDto,
    ): Promise<RevenueReportResponseDto> {
        return this.transactionsService.getRevenueReport(user.hotelId!, query);
    }

    @Post()
    async create(
        @CurrentUser() user: CurrentUserPayload,
        @Body() data: CreateTransactionDto
    ) {
        const { transactionDate, ...rest } = data;
        return this.transactionsService.createTransaction(user.hotelId!, {
            ...rest,
            transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
            createdById: user.id,
            createdAt: new Date()
        });
    }
}
