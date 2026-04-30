import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HotelsService } from './hotels.service';
import { HotelsController } from './hotels.controller';
import { Hotel } from './hotel.entity';
import { AuditLogModule } from '../common/audit-log.module';
import { AuditLogService } from '../audit-logs/audit-log.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([Hotel]),
        AuditLogModule,
    ],
    controllers: [HotelsController],
    providers: [HotelsService],
    exports: [HotelsService],
})
export class HotelsModule { }