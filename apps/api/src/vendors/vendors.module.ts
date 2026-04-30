import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VendorsController } from './vendors.controller';
import { VendorsService } from './vendors.service';
import { Vendor } from './vendor.entity';
import { AuditLogModule } from '../common/audit-log.module';

@Module({
    imports: [TypeOrmModule.forFeature([Vendor]), AuditLogModule],
    controllers: [VendorsController],
    providers: [VendorsService],
    exports: [VendorsService]
})
export class VendorsModule { }
