import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { Billing } from '../billings/billing.entity';
import { Checkin } from '../checkins/checkin.entity';
import { Checkout } from '../checkouts/checkout.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Billing, Checkin, Checkout]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}
