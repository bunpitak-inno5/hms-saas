import React from 'react';
import { Box, Typography, Container } from '@mui/material';
import { Construction } from '@mui/icons-material';

const OccupancyReportPage: React.FC = () => {
    return (
        <Box sx={{ 
            width: '100%',
            minHeight: 'calc(100vh - 64px)',
            display: 'flex',
            flexDirection: 'column',
            bgcolor: 'background.default'
        }}>
            {/* Header */}
            <Box sx={{ p: 3, borderBottom: 1, borderColor: 'divider' }}>
                <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    รายงานการเข้าพัก
                </Typography>
            </Box>
            
            {/* WIP Content */}
            <Container maxWidth="md" sx={{ 
                flex: 1, 
                display: 'flex', 
                flexDirection: 'column',
                alignItems: 'center', 
                justifyContent: 'center',
                textAlign: 'center',
                py: 8
            }}>
                <Construction sx={{ fontSize: 80, color: 'text.secondary', mb: 3 }} />
                <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
                    Work in Progress
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    หน้านี้อยู่ระหว่างการพัฒนา
                </Typography>
            </Container>
        </Box>
    );
};

export default OccupancyReportPage;
