import React from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';
import { TrendingUp, TrendingDown, AttachMoney, ShowChart } from '@mui/icons-material';
import type { RevenueReportSummaryDto } from '@hms/shared';

interface SummaryCardsProps {
    summary: RevenueReportSummaryDto;
}

const SummaryCards: React.FC<SummaryCardsProps> = ({ summary }) => {
    const cards = [
        {
            title: 'รายรับรวม',
            value: `฿${summary.totalIncome.toLocaleString()}`,
            icon: <TrendingUp />,
            color: 'success.main',
            bgColor: 'success.lighter'
        },
        {
            title: 'รายจ่ายรวม',
            value: `฿${summary.totalExpense.toLocaleString()}`,
            icon: <TrendingDown />,
            color: 'error.main',
            bgColor: 'error.lighter'
        },
        {
            title: 'กำไรสุทธิ',
            value: `฿${summary.netProfit.toLocaleString()}`,
            icon: <AttachMoney />,
            color: summary.netProfit >= 0 ? 'primary.main' : 'error.main',
            bgColor: summary.netProfit >= 0 ? 'primary.lighter' : 'error.lighter'
        },
        {
            title: 'อัตรากำไร',
            value: `${summary.profitMargin.toFixed(2)}%`,
            icon: <ShowChart />,
            color: 'info.main',
            bgColor: 'info.lighter'
        }
    ];

    return (
        <Box
            sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
                gap: { xs: 1, sm: 1.25, md: 2 },
                alignItems: 'stretch',
            }}
        >
            {cards.map((card, index) => (
                <Card
                    key={index}
                    sx={{
                        height: '100%',
                        border: 'none',
                        bgcolor: 'background.paper',
                        boxShadow: 'none',
                        transition: 'all 0.2s',
                        '&:hover': {
                            bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#FAFBFD',
                        },
                    }}
                >
                    <CardContent sx={{ p: { xs: 1.25, md: 2.25 }, '&:last-child': { pb: { xs: 1.25, md: 2.25 } } }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: { xs: 0.5, md: 1 } }}>
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ fontSize: { xs: '0.75rem', sm: '0.8125rem', md: '0.875rem' }, lineHeight: 1.2 }}
                            >
                                {card.title}
                            </Typography>
                            <Box
                                sx={{
                                    width: { xs: 32, sm: 36, md: 40 },
                                    height: { xs: 32, sm: 36, md: 40 },
                                    borderRadius: 1,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    bgcolor: card.bgColor,
                                    color: card.color,
                                    '& svg': { fontSize: { xs: 18, sm: 20, md: 21 } },
                                }}
                            >
                                {card.icon}
                            </Box>
                        </Box>
                        <Typography
                            variant="h4"
                            fontWeight="bold"
                            sx={{
                                color: card.color,
                                fontSize: { xs: '1.1rem', sm: '1.35rem', md: '2rem' },
                                lineHeight: 1.15,
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {card.value}
                        </Typography>
                    </CardContent>
                </Card>
            ))}
        </Box>
    );
};

export default SummaryCards;
