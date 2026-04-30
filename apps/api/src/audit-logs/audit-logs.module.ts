import { Module } from '@nestjs/common';
import { AuditLogsController } from './audit-logs.controller';
import { AuditLogModule } from '../common/audit-log.module';

@Module({
    imports: [AuditLogModule],
    controllers: [AuditLogsController],
})
export class AuditLogsModule { }
