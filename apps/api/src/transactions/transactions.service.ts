import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { Transaction } from './transaction.entity';
import { Checkin } from '../checkins/checkin.entity';
import { StockMovementsService } from '../stock-movements/stock-movements.service';
import { ProductsService } from '../products/products.service';
import { AuditLog } from '../audit-logs/audit-log.entity';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';
import {
    PageDto,
    PageMetaDto,
    TransactionType,
    StockMovementType,
    StockMovementReason,
    TransactionPageOptionsDto,
    CreateTransactionParams,
    RevenueReportQueryDto,
    RevenueReportResponseDto,
    RevenueReportSummaryDto,
    DailyRevenueDataDto,
    TransactionCategory
} from '../../../../packages/shared/src';

@Injectable()
export class TransactionsService extends BaseService<Transaction> {
    constructor(
        @InjectRepository(Transaction)
        private readonly transactionRepository: Repository<Transaction>,
        @InjectRepository(Checkin)
        private readonly checkinRepository: Repository<Checkin>,
        @InjectRepository(AuditLog)
        private readonly auditLogRepository: Repository<AuditLog>,
        private readonly stockMovementsService: StockMovementsService,
        private readonly productsService: ProductsService,
    ) {
        super(transactionRepository);
    }

    async createTransaction(hotelId: string, data: CreateTransactionParams, isCheckout: boolean = false): Promise<Transaction> {
        // Sanitize foreign keys: convert empty strings to null/undefined
        const sanitizedData: any = {
            ...data,
            vendorId: data.vendorId || null,
            relatedRoomId: data.relatedRoomId || null,
            transactionDate: data.transactionDate ? new Date(data.transactionDate) : new Date(),
        };

        // Handle items if present
        if (data.items && Array.isArray(data.items)) {
            sanitizedData.items = data.items.map(item => ({
                ...item,
                productId: item.productId || null,
                totalPrice: item.quantity * item.unitPrice,
                category: item.category || data.category // Fallback to transaction category if not specified
            }));
        }

        const transaction = this.transactionRepository.create({
            ...sanitizedData,
            hotelId,
        });
        const savedTransaction = (await this.transactionRepository.save(transaction)) as unknown as Transaction;

        // Process Stock Movements for items
        if (savedTransaction.items && savedTransaction.items.length > 0) {
            for (const item of savedTransaction.items) {
                if (item.productId) {
                    const product = await this.productsService.findOne(item.productId);
                    if (product && product.isStockItem && !isCheckout) {
                        const isIncome = data.type === TransactionType.INCOME;
                        await this.stockMovementsService.createMovement(hotelId, {
                            productId: item.productId,
                            type: isIncome ? StockMovementType.OUT : StockMovementType.IN,
                            reason: isIncome ? StockMovementReason.SALE : StockMovementReason.PURCHASE,
                            quantity: item.quantity,
                            referenceId: savedTransaction.id,
                            referenceType: 'TRANSACTION',
                            notes: isIncome
                                ? `Sale via Transaction #${savedTransaction.id}`
                                : `Purchase via Transaction #${savedTransaction.id}`,
                            unitCost: item.unitPrice,
                            createdById: data.createdById
                        });
                    }
                }
            }
        }

        // Create Audit Log
        await this.auditLogRepository.save(this.auditLogRepository.create({
            createdBy: data.createdById || 'SYSTEM',
            type: 'create',
            feature: Feature.TRANSACTION,
            details: {
                transactionId: savedTransaction.id,
                type: savedTransaction.type,
                category: savedTransaction.category,
                amount: savedTransaction.amount,
                transactionDate: savedTransaction.transactionDate,
                paymentMethod: savedTransaction.paymentMethod,
                notes: savedTransaction.notes,
                hotelId,
                itemCount: savedTransaction.items?.length || 0
            }
        }));

        return savedTransaction;
    }

    // Deprecated: Use createTransaction with items instead
    // async createStockPurchase(...)

    async getAllTransactions(): Promise<Transaction[]> {
        return await this.transactionRepository.find({
            relations: ['relatedRoom', 'vendor', 'createdBy', 'items', 'items.product'],
            order: { transactionDate: 'DESC' }
        });
    }

    async findWithPagination(hotelId: string, pageOptionsDto: TransactionPageOptionsDto): Promise<PageDto<Transaction>> {
        const queryBuilder = this.transactionRepository.createQueryBuilder('transaction');

        queryBuilder
            .leftJoinAndSelect('transaction.relatedRoom', 'relatedRoom')
            .leftJoinAndSelect('transaction.vendor', 'vendor')
            .leftJoinAndSelect('transaction.createdBy', 'createdBy')
            .leftJoinAndSelect('transaction.items', 'items')
            .leftJoinAndSelect('items.product', 'product')
            .leftJoin('billings', 'billing', 'CAST(billing.id AS TEXT) = transaction.billingId')
            .leftJoin('checkouts', 'checkout', 'CAST(checkout.id AS TEXT) = transaction.referenceId AND transaction.referenceType = :checkoutType', { checkoutType: 'CHECKOUT' })
            .addSelect([
                'billing.checkInDate',
                'billing.checkOutDate',
                'checkout.checkInDate',
                'checkout.checkOutDate'
            ])
            .where('transaction.hotelId = :hotelId', { hotelId })
            .andWhere('transaction.isCancelled = :isCancelled', { isCancelled: false });

        if (pageOptionsDto.startDate && pageOptionsDto.endDate) {
            queryBuilder.andWhere(
                "DATE((transaction.transactionDate AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') BETWEEN :startDate AND :endDate",
                {
                    startDate: pageOptionsDto.startDate,
                    endDate: pageOptionsDto.endDate
                }
            );
        }

        if (pageOptionsDto.type) {
            queryBuilder.andWhere('transaction.type = :type', { type: pageOptionsDto.type });
        }

        if (pageOptionsDto.category) {
            if (pageOptionsDto.category === TransactionCategory.TRANSACTION) {
                queryBuilder.andWhere('transaction.category != :category', { category: TransactionCategory.ROOM_REVENUE });
            } else {
                queryBuilder.andWhere('transaction.category = :category', { category: pageOptionsDto.category });
            }
        }

        if (pageOptionsDto.roomId) {
            queryBuilder.andWhere('transaction.relatedRoomId = :roomId', { roomId: pageOptionsDto.roomId });
        }

        if (pageOptionsDto.q) {
            queryBuilder.andWhere('(transaction.notes ILIKE :q OR vendor.name ILIKE :q)', { q: `%${pageOptionsDto.q}%` });
        }

        queryBuilder
            .orderBy('transaction.transactionDate', pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities, raw } = await queryBuilder.getRawAndEntities();

        // Enrich transactions with checkInDate/checkOutDate from billing or checkout
        const enrichedEntities = entities.map((entity, index) => {
            const rawData = raw[index];

            // Get checkInDate/checkOutDate from joined billing or checkout
            const checkInDate = rawData?.billing_checkInDate || rawData?.checkout_checkInDate || null;
            const checkOutDate = rawData?.billing_checkOutDate || rawData?.checkout_checkOutDate || null;

            // Add computed fields (not in entity, but in response)
            return {
                ...entity,
                checkInDate: checkInDate ? new Date(checkInDate) : null,
                checkOutDate: checkOutDate ? new Date(checkOutDate) : null,
            } as Transaction & { checkInDate: Date | null; checkOutDate: Date | null; };
        });

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(enrichedEntities, pageMetaDto);
    }

    async getSummary(hotelId: string, startDate: string, endDate: string) {
        const queryBuilder = this.transactionRepository.createQueryBuilder('transaction')
            .where('transaction.hotelId = :hotelId', { hotelId })
            .andWhere('transaction.isCancelled = :isCancelled', { isCancelled: false });

        if (startDate && endDate) {
            queryBuilder.andWhere('DATE(transaction.transactionDate) BETWEEN :startDate AND :endDate', {
                startDate,
                endDate
            });
        }

        const incomeResult = await queryBuilder.clone()
            .andWhere('transaction.type = :type', { type: TransactionType.INCOME })
            .select('SUM(transaction.amount)', 'sum')
            .getRawOne();

        const expenseResult = await queryBuilder.clone()
            .andWhere('transaction.type = :type', { type: TransactionType.EXPENSE })
            .select('SUM(transaction.amount)', 'sum')
            .getRawOne();

        const count = await queryBuilder.getCount();

        const income = Number(incomeResult?.sum || 0);
        const expense = Number(expenseResult?.sum || 0);

        return {
            income,
            expense,
            profit: income - expense,
            transactionCount: count
        };
    }

    /**
     * Find transactions by billingId (for new data)
     */
    async findByBillingId(billingId: string): Promise<Transaction[]> {
        return this.transactionRepository.find({
            where: { billingId },
        });
    }

    /**
     * Find transactions by referenceId and referenceType (for old data)
     */
    async findByReference(referenceId: string, referenceType: string): Promise<Transaction[]> {
        return this.transactionRepository.find({
            where: {
                referenceId,
                referenceType,
            },
        });
    }

    /**
     * Find transactions by room and date criteria
     * หา transaction ที่ตรงกับเงื่อนไขห้องและวันที่
     */
    async findByRoomAndDate(params: {
        hotelId: string;
        roomId: string;
        checkOutDate: Date;
        totalAmount: number;
    }): Promise<Transaction[]> {

        const checkOutDateStart = new Date(params.checkOutDate);
        checkOutDateStart.setHours(0, 0, 0, 0);

        const checkOutDateEnd = new Date(params.checkOutDate);
        checkOutDateEnd.setHours(23, 59, 59, 999);

        // Allow ±0.01 difference for rounding errors
        const amountTolerance = 0.01;
        const minAmount = params.totalAmount - amountTolerance;
        const maxAmount = params.totalAmount + amountTolerance;

        return this.transactionRepository.find({
            where: {
                hotelId: params.hotelId,
                relatedRoomId: params.roomId,
                referenceType: 'CHECKOUT',
                isCancelled: false,
            },
        }).then(transactions => {
            // Filter by date and amount in memory (more flexible than SQL)
            return transactions.filter(t => {
                const transactionDate = new Date(t.transactionDate);
                const isSameDay = transactionDate >= checkOutDateStart && transactionDate <= checkOutDateEnd;
                const amountMatches = Number(t.amount) >= minAmount && Number(t.amount) <= maxAmount;
                return isSameDay && amountMatches;
            });
        });
    }

    /**
     * Cancel transactions
     */
    async cancelTransactions(transactionIds: string[], cancelledById: string): Promise<void> {
        if (transactionIds.length === 0) return;

        await this.transactionRepository
            .createQueryBuilder()
            .update(Transaction)
            .set({
                isCancelled: true,
            })
            .where('id IN (:...ids)', { ids: transactionIds })
            .execute();

        // Create audit logs for each cancelled transaction
        const transactions = await this.transactionRepository.find({
            where: transactionIds.map(id => ({ id })),
        });

        for (const transaction of transactions) {
            await this.auditLogRepository.save(this.auditLogRepository.create({
                createdBy: cancelledById,
                type: 'update',
                feature: Feature.TRANSACTION,
                details: {
                    transactionId: transaction.id,
                    action: 'cancel',
                    amount: transaction.amount,
                    type: transaction.type,
                    category: transaction.category,
                    hotelId: transaction.hotelId,
                }
            }));
        }
    }

    /**
     * Restore (uncancel) transactions
     */
    async restoreTransactions(transactionIds: string[], restoredById: string): Promise<void> {
        if (transactionIds.length === 0) return;

        await this.transactionRepository
            .createQueryBuilder()
            .update(Transaction)
            .set({
                isCancelled: false,
            })
            .where('id IN (:...ids)', { ids: transactionIds })
            .execute();

        // Create audit logs for each restored transaction
        const transactions = await this.transactionRepository.find({
            where: transactionIds.map(id => ({ id })),
        });

        for (const transaction of transactions) {
            await this.auditLogRepository.save(this.auditLogRepository.create({
                createdBy: restoredById,
                type: 'update',
                feature: Feature.TRANSACTION,
                details: {
                    transactionId: transaction.id,
                    action: 'restore',
                    amount: transaction.amount,
                    type: transaction.type,
                    category: transaction.category,
                    hotelId: transaction.hotelId,
                }
            }));
        }
    }

    /**
     * Get Revenue Report
     * รายงานรายได้: สรุปรายรับ-รายจ่าย-กำไร แยกตามวันและหมวดหมู่
     */
    async getRevenueReport(hotelId: string, query: RevenueReportQueryDto): Promise<RevenueReportResponseDto> {
        const queryBuilder = this.transactionRepository
            .createQueryBuilder('transaction')
            .where('transaction.hotelId = :hotelId', { hotelId })
            .andWhere('transaction.isCancelled = :isCancelled', { isCancelled: false });

        const parseDateOnly = (value: string) => {
            const parts = value.split('-').map(Number);
            if (parts.length !== 3 || parts.some(n => Number.isNaN(n))) return new Date(value);
            const [year, month, day] = parts;
            return new Date(year, month - 1, day);
        };

        // Filter by date range
        // Cast timestamp as UTC, then convert to Bangkok timezone before extracting date
        if (query.startDate && query.endDate) {
            queryBuilder.andWhere(
                "DATE((transaction.transactionDate AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') BETWEEN :startDate AND :endDate",
                {
                    startDate: query.startDate,
                    endDate: query.endDate
                }
            );
        }

        const transactions = await queryBuilder
            .orderBy('transaction.transactionDate', 'ASC')
            .getMany();

        // Determine grouping strategy based on date range
        const start = query.startDate ? parseDateOnly(query.startDate) : new Date();
        const end = query.endDate ? parseDateOnly(query.endDate) : new Date();
        const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

        const isSingleDay = daysDiff === 0;
        const isMonthlyGrouping = daysDiff > 31;

        // Fetch checkins for the same date range — filter and group by checkoutTime
        // to align with transactionDate (revenue is recorded at checkout/payment time)
        const checkinQueryBuilder = this.checkinRepository
            .createQueryBuilder('checkin')
            .where('checkin.hotelId = :hotelId', { hotelId })
            .select(['checkin.checkoutTime']);

        if (query.startDate && query.endDate) {
            checkinQueryBuilder.andWhere(
                "DATE((checkin.checkoutTime AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') BETWEEN :startDate AND :endDate",
                { startDate: query.startDate, endDate: query.endDate }
            );
        }

        const checkins = await checkinQueryBuilder.getMany();

        // 1. Calculate Summary
        const totalIncome = transactions
            .filter(t => t.type === TransactionType.INCOME)
            .reduce((sum, t) => sum + Number(t.amount), 0);

        const totalExpense = transactions
            .filter(t => t.type === TransactionType.EXPENSE)
            .reduce((sum, t) => sum + Number(t.amount), 0);

        const netProfit = totalIncome - totalExpense;
        const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

        const summary: RevenueReportSummaryDto = {
            totalIncome,
            totalExpense,
            netProfit,
            profitMargin: Number(profitMargin.toFixed(2))
        };

        // 2. Group by Hour, Date, or Month
        let dailyData: DailyRevenueDataDto[];

        if (isSingleDay) {
            // Group by hour for single day
            const hourlyMap = new Map<number, { income: number; expense: number; }>();

            transactions.forEach(t => {
                // Convert UTC to Bangkok time
                const bangkokTime = new Date(t.transactionDate.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
                const hour = bangkokTime.getHours();
                if (!hourlyMap.has(hour)) {
                    hourlyMap.set(hour, { income: 0, expense: 0 });
                }
                const hourly = hourlyMap.get(hour)!;
                if (t.type === TransactionType.INCOME) {
                    hourly.income += Number(t.amount);
                } else {
                    hourly.expense += Number(t.amount);
                }
            });

            // Group checkins by checkout hour
            const checkinHourlyMap = new Map<number, number>();
            checkins.forEach(c => {
                const bangkokTime = new Date(c.checkoutTime.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
                const hour = bangkokTime.getHours();
                checkinHourlyMap.set(hour, (checkinHourlyMap.get(hour) || 0) + 1);
            });

            // Create hourly data for all 24 hours
            dailyData = Array.from({ length: 24 }, (_, hour) => {
                const data = hourlyMap.get(hour) || { income: 0, expense: 0 };
                const dateStr = query.startDate || (() => {
                    const y = start.getFullYear();
                    const m = String(start.getMonth() + 1).padStart(2, '0');
                    const d = String(start.getDate()).padStart(2, '0');
                    return `${y}-${m}-${d}`;
                })();
                return {
                    date: `${dateStr}T${hour.toString().padStart(2, '0')}:00:00`,
                    income: data.income,
                    expense: data.expense,
                    profit: data.income - data.expense,
                    checkinsCount: checkinHourlyMap.get(hour) || 0,
                };
            });
        } else if (isMonthlyGrouping) {
            // Group by month for long periods (> 31 days)
            const monthlyMap = new Map<string, { income: number; expense: number; }>();

            transactions.forEach(t => {
                // Convert UTC to Bangkok time
                const bangkokTime = new Date(t.transactionDate.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
                const monthKey = `${bangkokTime.getFullYear()}-${(bangkokTime.getMonth() + 1).toString().padStart(2, '0')}`;
                if (!monthlyMap.has(monthKey)) {
                    monthlyMap.set(monthKey, { income: 0, expense: 0 });
                }
                const monthly = monthlyMap.get(monthKey)!;
                if (t.type === TransactionType.INCOME) {
                    monthly.income += Number(t.amount);
                } else {
                    monthly.expense += Number(t.amount);
                }
            });

            // Group checkins by checkout month
            const checkinMonthlyMap = new Map<string, number>();
            checkins.forEach(c => {
                const bangkokTime = new Date(c.checkoutTime.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
                const monthKey = `${bangkokTime.getFullYear()}-${(bangkokTime.getMonth() + 1).toString().padStart(2, '0')}`;
                checkinMonthlyMap.set(monthKey, (checkinMonthlyMap.get(monthKey) || 0) + 1);
            });

            // Generate all months in the range
            const startYear = start.getFullYear();
            const startMonth = start.getMonth();
            const endYear = end.getFullYear();
            const endMonth = end.getMonth();

            const allMonths: DailyRevenueDataDto[] = [];

            for (let year = startYear; year <= endYear; year++) {
                const firstMonth = year === startYear ? startMonth : 0;
                const lastMonth = year === endYear ? endMonth : 11;

                for (let month = firstMonth; month <= lastMonth; month++) {
                    const monthKey = `${year}-${(month + 1).toString().padStart(2, '0')}`;
                    const data = monthlyMap.get(monthKey) || { income: 0, expense: 0 };
                    allMonths.push({
                        date: `${monthKey}-01M`, // Mark as monthly data with 'M' suffix
                        income: data.income,
                        expense: data.expense,
                        profit: data.income - data.expense,
                        checkinsCount: checkinMonthlyMap.get(monthKey) || 0,
                    });
                }
            }

            dailyData = allMonths;
        } else {
            // Group by date for multiple days (up to 31 days)
            const dailyMap = new Map<string, { income: number; expense: number; }>();

            transactions.forEach(t => {
                // Convert UTC to Bangkok time
                const bangkokTime = new Date(t.transactionDate.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
                const y = bangkokTime.getFullYear();
                const m = String(bangkokTime.getMonth() + 1).padStart(2, '0');
                const d = String(bangkokTime.getDate()).padStart(2, '0');
                const dateStr = `${y}-${m}-${d}`;
                if (!dailyMap.has(dateStr)) {
                    dailyMap.set(dateStr, { income: 0, expense: 0 });
                }
                const daily = dailyMap.get(dateStr)!;
                if (t.type === TransactionType.INCOME) {
                    daily.income += Number(t.amount);
                } else {
                    daily.expense += Number(t.amount);
                }
            });

            // Group checkins by checkout date
            const checkinDailyMap = new Map<string, number>();
            checkins.forEach(c => {
                const bangkokTime = new Date(c.checkoutTime.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
                const y = bangkokTime.getFullYear();
                const m = String(bangkokTime.getMonth() + 1).padStart(2, '0');
                const d = String(bangkokTime.getDate()).padStart(2, '0');
                const dateStr = `${y}-${m}-${d}`;
                checkinDailyMap.set(dateStr, (checkinDailyMap.get(dateStr) || 0) + 1);
            });

            dailyData = Array.from(dailyMap.entries())
                .map(([date, data]) => ({
                    date,
                    income: data.income,
                    expense: data.expense,
                    profit: data.income - data.expense,
                    checkinsCount: checkinDailyMap.get(date) || 0,
                }))
                .sort((a, b) => a.date.localeCompare(b.date));
        }

        return {
            summary,
            dailyData
        };
    }
}
