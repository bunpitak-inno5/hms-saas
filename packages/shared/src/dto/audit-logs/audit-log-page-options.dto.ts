import { PageOptionsDto } from '../common/page-options.dto';

export interface AuditLogPageOptionsDto extends PageOptionsDto {
    startDate?: string;
    endDate?: string;
    type?: 'create' | 'update' | 'delete';
    feature?: string;
    userId?: string;
}