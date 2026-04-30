import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards';
import { AuditLogService } from './audit-log.service';
import { AuditLogPageOptionsDto } from '../../../../packages/shared/src/dto/audit-logs/audit-log-page-options.dto';
import { CurrentUser, CurrentUserPayload } from 'src/auth/decorators';


@Controller('audit-logs')
@UseGuards(JwtAuthGuard)
export class AuditLogsController {
    constructor(
        private readonly auditLogService: AuditLogService
    ) { }

    @Get()
    async findAll(
        @CurrentUser() user: CurrentUserPayload,
        @Query() pageOptionsDto: AuditLogPageOptionsDto
    ) {
        return this.auditLogService.findWithPagination(pageOptionsDto);
    }
}
