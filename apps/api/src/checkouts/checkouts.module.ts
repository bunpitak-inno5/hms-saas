import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CheckoutsService } from './checkouts.service';
import { CheckoutsController } from './checkouts.controller';
import { Checkout } from './checkout.entity';
import { Checkin } from '../checkins/checkin.entity';
import { Reservation } from '../reservations/reservation.entity';
import { BillingsModule } from '../billings/billings.module';
import { RoomInspectionsModule } from '../room-inspections/room-inspections.module';
import { RoomsModule } from '../rooms/rooms.module';
import { HousekeepingModule } from 'src/housekeeping/housekeeping.module';
import { ExtraChargesModule } from '../extra-charges/extra-charges.module';
import { HotelsModule } from 'src/hotels/hotels.module';
import { Hotel } from 'src/hotels/hotel.entity';
import { OrdersModule } from '../orders/orders.module';
import { Room } from '../rooms/room.entity';
import { RoomType } from '../room-types/room-type.entity';
import { AuditLogModule } from 'src/common/audit-log.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { Guest } from '../guests/guest.entity';
import { RoomTransfersModule } from 'src/room-transfers/room-transfers.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Checkout, Checkin, Reservation, Hotel, Room, RoomType, Guest]),
    BillingsModule,
    RoomInspectionsModule,
    RoomsModule,
    HousekeepingModule,
    ExtraChargesModule,
    HotelsModule,
    OrdersModule,
    AuditLogModule,
    TransactionsModule,
    RoomTransfersModule
  ],
  controllers: [CheckoutsController],
  providers: [CheckoutsService],
})
export class CheckoutsModule { }
