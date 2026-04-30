import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReservationsService } from './reservations.service';
import { ReservationsController } from './reservations.controller';
import { Reservation } from './reservation.entity';
import { Room } from '../rooms/room.entity';
import { Checkin } from '../checkins/checkin.entity';
import { Checkout } from '../checkouts/checkout.entity';
import { Hotel } from '../hotels/hotel.entity';
import { AuditLogModule } from '../common/audit-log.module';
import { AuditLogService } from '../audit-logs/audit-log.service';

@Module({
    imports: [TypeOrmModule.forFeature([Reservation, Room, Checkin, Checkout, Hotel]), AuditLogModule],
    controllers: [ReservationsController],
    providers: [ReservationsService],
    exports: [ReservationsService],
})
export class ReservationsModule { }