import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DamageItemsMasterService } from './damage-items-master.service';
import { DamageItemsMasterController } from './damage-items-master.controller';
import { DamageItemMaster } from './damage-item-master.entity';
import { AuditLogModule } from '../common/audit-log.module';
import { AuditLogService } from '../audit-logs/audit-log.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([DamageItemMaster]),
        AuditLogModule,
    ],
    controllers: [DamageItemsMasterController],
    providers: [DamageItemsMasterService],
    exports: [DamageItemsMasterService],
})
export class DamageItemsMasterModule { }