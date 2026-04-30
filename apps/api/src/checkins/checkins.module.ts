import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CheckinsService } from './checkins.service';
import { CheckinsController } from './checkins.controller';
import { Checkin } from './checkin.entity';
import { Reservation } from '../reservations/reservation.entity';
import { Checkout } from '../checkouts/checkout.entity';
import { Hotel } from '../hotels/hotel.entity';
import { Guest } from 'src/guests/guest.entity';
import { GuestsModule } from 'src/guests/guests.module';
import { RoomsModule } from 'src/rooms/rooms.module';
import { AuditLogModule } from 'src/common/audit-log.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Checkin, Reservation, Checkout, Hotel]),
        forwardRef(() => GuestsModule),
        forwardRef(() => RoomsModule),
        forwardRef(() => AuditLogModule),
    ],
    controllers: [CheckinsController],
    providers: [CheckinsService],
    exports: [CheckinsService],
})
export class CheckinsModule { }