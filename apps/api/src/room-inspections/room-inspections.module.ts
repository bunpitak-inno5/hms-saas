import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomInspectionsService } from './room-inspections.service';
import { RoomInspectionsController } from './room-inspections.controller';
import { RoomInspection } from './room-inspection.entity';
import { HousekeepingModule } from 'src/housekeeping/housekeeping.module';
import { OrdersModule } from '../orders/orders.module';
import { Checkout } from '../checkouts/checkout.entity';
import { DamageItemsMasterModule } from '../damage-items-master/damage-items-master.module';
import { AuditLogModule } from '../common/audit-log.module';
import { AuditLogService } from '../audit-logs/audit-log.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([RoomInspection, Checkout]),
        forwardRef(() => HousekeepingModule),
        OrdersModule,
        DamageItemsMasterModule,
        AuditLogModule,
    ],
    controllers: [RoomInspectionsController],
    providers: [RoomInspectionsService],
    exports: [RoomInspectionsService],
})
export class RoomInspectionsModule { }