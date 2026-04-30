import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';
import { Transaction } from './transaction.entity';
import { TransactionItem } from './transaction-item.entity';
import { AuditLog } from '../audit-logs/audit-log.entity';
import { Billing } from '../billings/billing.entity';
import { Checkout } from '../checkouts/checkout.entity';
import { Checkin } from '../checkins/checkin.entity';
import { StockMovementsModule } from '../stock-movements/stock-movements.module';
import { VendorsModule } from '../vendors/vendors.module';
import { ProductsModule } from '../products/products.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Transaction, TransactionItem, AuditLog, Billing, Checkout, Checkin]),
        StockMovementsModule,
        ProductsModule
    ],
    controllers: [TransactionsController],
    providers: [TransactionsService],
    exports: [TransactionsService]
})
export class TransactionsModule { }
