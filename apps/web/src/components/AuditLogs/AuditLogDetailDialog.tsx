import React from 'react';
import { Box, Typography, Dialog, DialogTitle, DialogContent, IconButton, Divider, Grid2, Chip } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import type { AuditLog } from '@/features/Reports/Services/reportsService';
import dayjs from 'dayjs';
import { getAuditFeatureLabel } from './auditFeatureMapping';

interface AuditLogDetailDialogProps {
    open: boolean;
    onClose: () => void;
    auditLog: AuditLog | null;
}

const AuditLogDetailDialog: React.FC<AuditLogDetailDialogProps> = ({
    open,
    onClose,
    auditLog
}) => {
    if (!auditLog) return null;

    const getTypeLabel = (type: 'create' | 'update' | 'delete') => {
        const labels = {
            create: 'สร้าง',
            update: 'แก้ไข',
            delete: 'ลบ'
        };
        return labels[type] || type;
    };

    const getTypeColor = (type: 'create' | 'update' | 'delete') => {
        const colors = {
            create: 'success',
            update: 'warning',
            delete: 'error'
        };
        return colors[type] as 'success' | 'warning' | 'error';
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" fontWeight="bold">
                    รายละเอียด Audit Log
                </Typography>
                <IconButton onClick={onClose} size="small">
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <Divider />
            <DialogContent>
                <Grid2 container spacing={3}>
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            วันที่และเวลา
                        </Typography>
                        <Typography variant="body1" fontWeight={500}>
                            {dayjs(auditLog.createdAt).format('DD/MM/YYYY HH:mm:ss')}
                        </Typography>
                    </Grid2>

                    <Grid2 size={{ xs: 12, sm: 6 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            การกระทำ
                        </Typography>
                        <Chip
                            label={getTypeLabel(auditLog.type)}
                            color={getTypeColor(auditLog.type)}
                            size="small"
                        />
                    </Grid2>

                    <Grid2 size={{ xs: 12, sm: 6 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            ฟีเจอร์
                        </Typography>
                        <Typography variant="body1" fontWeight={500}>
                            {getAuditFeatureLabel(auditLog.feature)}
                        </Typography>
                    </Grid2>

                    <Grid2 size={{ xs: 12, sm: 6 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            ผู้ดำเนินการ
                        </Typography>
                        <Typography variant="body1" fontWeight={500}>
                            {auditLog.createdBy}
                        </Typography>
                    </Grid2>

                    <Grid2 size={{ xs: 12 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            รายละเอียด
                        </Typography>
                        <Box
                            sx={{
                                bgcolor: 'action.hover',
                                p: 2,
                                borderRadius: 1,
                                border: '1px solid',
                                borderColor: 'divider',
                                maxHeight: 300,
                                overflow: 'auto',
                            }}
                        >
                            <pre style={{ margin: 0, fontFamily: 'monospace', fontSize: '0.875rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                {auditLog.details ? JSON.stringify(auditLog.details, null, 2) : 'ไม่มีข้อมูล'}
                            </pre>
                        </Box>
                    </Grid2>
                </Grid2>
            </DialogContent>
        </Dialog>
    );
};

export default AuditLogDetailDialog;
