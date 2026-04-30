import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomTransfersService } from './room-transfers.service';
import { RoomTransfersController } from './room-transfers.controller';
import { RoomTransfer } from './room-transfer.entity';
import { RoomsModule } from '../rooms/rooms.module';
import { HousekeepingModule } from 'src/housekeeping/housekeeping.module';
import { CheckinsModule } from '../checkins/checkins.module';
import { ReservationsModule } from '../reservations/reservations.module';
import { OrdersModule } from 'src/orders/orders.module';
import { AuditLogModule } from '../common/audit-log.module';
import { AuditLogService } from '../audit-logs/audit-log.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([RoomTransfer]),
        RoomsModule,
        HousekeepingModule,
        CheckinsModule,
        ReservationsModule,
        OrdersModule,
        AuditLogModule,
    ],
    controllers: [RoomTransfersController],
    providers: [RoomTransfersService],
    exports: [RoomTransfersService],
})
export class RoomTransfersModule { }
