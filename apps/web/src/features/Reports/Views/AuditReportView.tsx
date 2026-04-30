import React, { useState } from 'react';
import { Box, Typography } from '@mui/material';
import type { AuditLog } from '../Services/reportsService';
import { PageDto, AuditLogPageOptionsDto } from '@hms/shared';
import { pageSubtitleSx } from '@/constants/pageTypography';
import AuditLogTable from '@/components/AuditLogs/AuditLogTable';
import AuditLogDetailDialog from '@/components/AuditLogs/AuditLogDetailDialog';

interface AuditReportViewProps {
    refreshTrigger: number;
    onFetchData: (params: AuditLogPageOptionsDto) => Promise<PageDto<AuditLog>>;
}

const AuditReportView: React.FC<AuditReportViewProps> = ({
    refreshTrigger,
    onFetchData
}) => {
    const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLog | null>(null);
    const [detailDialogOpen, setDetailDialogOpen] = useState(false);

    const handleRowClick = (auditLog: AuditLog) => {
        setSelectedAuditLog(auditLog);
        setDetailDialogOpen(true);
    };

    return (
        <Box
            sx={{
                width: '100%',
                maxWidth: 'none',
                p: { xs: 1, md: 2 },
                bgcolor: 'background.default',
                minHeight: '100vh',
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    justifyContent: 'space-between',
                    gap: { xs: 1.5, sm: 2 },
                    mb: { xs: 3, md: 4 },
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="h4"
                        sx={{
                            fontWeight: 'bold',
                            color: 'text.primary',
                            mb: { xs: 0.5, md: 1 },
                            fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2rem' },
                        }}
                    >
                        บันทึกการใช้งาน
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        บันทึกการเปลี่ยนแปลงข้อมูลและการกระทำต่างๆ ในระบบ
                    </Typography>
                </Box>
            </Box>

            <AuditLogTable
                refreshTrigger={refreshTrigger}
                onRowClick={handleRowClick}
                onFetchData={onFetchData}
            />

            <AuditLogDetailDialog
                open={detailDialogOpen}
                onClose={() => setDetailDialogOpen(false)}
                auditLog={selectedAuditLog}
            />
        </Box>
    );
};

export default AuditReportView;
