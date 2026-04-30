import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AmenitiesMasterService } from './amenities-master.service';
import { AmenitiesMasterController } from './amenities-master.controller';
import { AmenityMaster } from './amenity-master.entity';
import { AuditLogModule } from '../common/audit-log.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([AmenityMaster]),
        AuditLogModule,
    ],
    controllers: [AmenitiesMasterController],
    providers: [AmenitiesMasterService],
    exports: [AmenitiesMasterService],
})
export class AmenitiesMasterModule { }
