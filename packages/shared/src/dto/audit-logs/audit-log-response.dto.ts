export interface AuditLogResponseDto {
    id: string;
    createdAt: Date;
    createdBy: string;
    type: 'create' | 'update' | 'delete';
    details: Record<string, any>;
    feature: string;
}


