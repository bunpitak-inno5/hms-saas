import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog } from '../audit-logs/audit-log.entity';
import { AuditLogService } from '../audit-logs/audit-log.service';

@Module({
    imports: [TypeOrmModule.forFeature([AuditLog])],
    providers: [AuditLogService],
    exports: [AuditLogService],
})
export class AuditLogModule { }
