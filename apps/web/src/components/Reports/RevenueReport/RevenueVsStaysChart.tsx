import React from 'react';
import { Card, CardContent, Typography, useTheme } from '@mui/material';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    TooltipItem,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { DailyRevenueDataDto } from '@hms/shared';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

interface RevenueVsStaysChartProps {
    dailyData: DailyRevenueDataDto[];
}

const RevenueVsStaysChart: React.FC<RevenueVsStaysChartProps> = ({ dailyData }) => {
    const theme = useTheme();

    if (dailyData.length === 0) {
        return (
            <Card sx={{ border: 'none' }}>
                <CardContent>
                    <Typography variant="h6" gutterBottom>
                        รายรับเทียบจำนวนการเข้าพัก
                    </Typography>
                    <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 4 }}>
                        ไม่มีข้อมูล
                    </Typography>
                </CardContent>
            </Card>
        );
    }

    const isHourlyData = dailyData[0].date.includes('T') && !dailyData[0].date.endsWith('M');
    const isMonthlyData = dailyData[0].date.endsWith('M');

    const labels = dailyData.map(d => {
        if (isMonthlyData) {
            const dateStr = d.date.replace('M', '');
            const date = new Date(dateStr);
            return format(date, 'MMM yyyy', { locale: th });
        } else if (isHourlyData) {
            const date = new Date(d.date);
            return format(date, 'HH:mm');
        } else {
            const date = new Date(d.date);
            return format(date, 'dd MMM', { locale: th });
        }
    });

    const data = {
        labels,
        datasets: [
            {
                label: 'รายรับ (บาท)',
                data: dailyData.map(d => d.income),
                backgroundColor: 'rgba(16, 185, 129, 0.75)',
                borderColor: 'rgb(16, 185, 129)',
                borderWidth: 1,
                yAxisID: 'yRevenue',
                order: 2,
            },
            {
                label: 'จำนวนการเข้าพัก (ครั้ง)',
                data: dailyData.map(d => d.checkinsCount ?? 0),
                backgroundColor: 'rgba(139, 92, 246, 0.75)',
                borderColor: 'rgb(139, 92, 246)',
                borderWidth: 1,
                yAxisID: 'yStays',
                order: 1,
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: 'index' as const,
            intersect: false,
        },
        plugins: {
            legend: {
                position: 'top' as const,
                labels: {
                    color: theme.palette.text.primary,
                },
            },
            title: {
                display: false,
            },
            tooltip: {
                callbacks: {
                    label: function (context: TooltipItem<'bar'>) {
                        const label = context.dataset.label || '';
                        const value = context.parsed.y ?? 0;
                        if (context.datasetIndex === 0) {
                            return `${label}: ฿${value.toLocaleString()}`;
                        }
                        return `${label}: ${value} ครั้ง`;
                    },
                },
            },
        },
        scales: {
            x: {
                ticks: {
                    color: theme.palette.text.secondary,
                    maxRotation: 45,
                },
                grid: {
                    color:
                        theme.palette.mode === 'dark'
                            ? 'rgba(255, 255, 255, 0.08)'
                            : 'rgba(0, 0, 0, 0.06)',
                },
            },
            yRevenue: {
                type: 'linear' as const,
                position: 'left' as const,
                beginAtZero: true,
                ticks: {
                    color: 'rgb(16, 185, 129)',
                    callback: function (value: string | number) {
                        return '฿' + Number(value).toLocaleString();
                    },
                },
                grid: {
                    color:
                        theme.palette.mode === 'dark'
                            ? 'rgba(255, 255, 255, 0.08)'
                            : 'rgba(0, 0, 0, 0.06)',
                },
                title: {
                    display: true,
                    text: 'รายรับ (บาท)',
                    color: 'rgb(16, 185, 129)',
                    font: { size: 11 },
                },
            },
            yStays: {
                type: 'linear' as const,
                position: 'right' as const,
                beginAtZero: true,
                ticks: {
                    color: 'rgb(139, 92, 246)',
                    stepSize: 1,
                    callback: function (value: string | number) {
                        return Number.isInteger(Number(value)) ? value : '';
                    },
                },
                grid: {
                    drawOnChartArea: false,
                },
                title: {
                    display: true,
                    text: 'จำนวนการเข้าพัก (ครั้ง)',
                    color: 'rgb(139, 92, 246)',
                    font: { size: 11 },
                },
            },
        },
    };

    const chartTitle = isHourlyData
        ? 'รายรับเทียบจำนวนการเข้าพัก (รายชั่วโมง)'
        : isMonthlyData
            ? 'รายรับเทียบจำนวนการเข้าพัก (รายเดือน)'
            : 'รายรับเทียบจำนวนการเข้าพัก (รายวัน)';

    return (
        <Card sx={{ border: 'none' }}>
            <CardContent>
                <Typography variant="h6" gutterBottom>
                    {chartTitle}
                </Typography>
                <div style={{ height: '400px' }}>
                    <Bar data={data} options={options} />
                </div>
            </CardContent>
        </Card>
    );
};

export default RevenueVsStaysChart;
