import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExtraChargesService } from './extra-charges.service';
import { ExtraChargesController } from './extra-charges.controller';
import { ExtraCharge } from './extra-charge.entity';
import { AuditLogModule } from '../common/audit-log.module';

@Module({
    imports: [TypeOrmModule.forFeature([ExtraCharge]), AuditLogModule],
    controllers: [ExtraChargesController],
    providers: [ExtraChargesService],
    exports: [ExtraChargesService],
})
export class ExtraChargesModule { }
