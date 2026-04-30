import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HousekeepingService } from './housekeeping.service';
import { HousekeepingController } from './housekeeping.controller';
import { Housekeeping } from './housekeeping.entity';
import { RoomsModule } from 'src/rooms/rooms.module';
import { AuditLogModule } from '../common/audit-log.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Housekeeping]),
        forwardRef(() => RoomsModule),
        AuditLogModule,
    ],
    controllers: [HousekeepingController],
    providers: [HousekeepingService],
    exports: [HousekeepingService],
})
export class HousekeepingModule { }