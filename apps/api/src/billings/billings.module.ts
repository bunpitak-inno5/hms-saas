import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BillingsService } from './billings.service';
import { BillingsController } from './billings.controller';
import { Billing } from './billing.entity';
import { BillingDetail } from './billing-detail.entity';
import { Guest } from '../guests/guest.entity';
import { TransactionsModule } from '../transactions/transactions.module';
import { Checkout } from '../checkouts/checkout.entity';
import { AuditLogModule } from '../common/audit-log.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Billing, BillingDetail, Guest, Checkout]),
    TransactionsModule,
    AuditLogModule,
  ],
  controllers: [BillingsController],
  providers: [BillingsService],
  exports: [BillingsService],
})
export class BillingsModule { }
