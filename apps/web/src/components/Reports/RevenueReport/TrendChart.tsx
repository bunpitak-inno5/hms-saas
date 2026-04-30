import React from 'react';
import { Card, CardContent, Typography, useTheme } from '@mui/material';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
    TooltipItem
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { DailyRevenueDataDto } from '@hms/shared';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

interface TrendChartProps {
    dailyData: DailyRevenueDataDto[];
}

const TrendChart: React.FC<TrendChartProps> = ({ dailyData }) => {
    const theme = useTheme();
    if (dailyData.length === 0) {
        return (
            <Card sx={{ border: 'none' }}>
                <CardContent>
                    <Typography variant="h6" gutterBottom>
                        แนวโน้มรายรับ-รายจ่าย-กำไร
                    </Typography>
                    <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 4 }}>
                        ไม่มีข้อมูล
                    </Typography>
                </CardContent>
            </Card>
        );
    }

    // Determine data type: hourly (has 'T'), monthly (ends with 'M'), or daily
    const isHourlyData = dailyData.length > 0 && dailyData[0].date.includes('T') && !dailyData[0].date.endsWith('M');
    const isMonthlyData = dailyData.length > 0 && dailyData[0].date.endsWith('M');

    const labels = dailyData.map(d => {
        if (isMonthlyData) {
            // Remove 'M' suffix and format as month (e.g., "ม.ค. 2025")
            const dateStr = d.date.replace('M', '');
            const date = new Date(dateStr);
            return format(date, 'MMM yyyy', { locale: th });
        } else if (isHourlyData) {
            // Show hour for hourly data (e.g., "14:00")
            const date = new Date(d.date);
            return format(date, 'HH:mm');
        } else {
            // Show date for daily data (e.g., "01 ธ.ค.")
            const date = new Date(d.date);
            return format(date, 'dd MMM', { locale: th });
        }
    });

    const data = {
        labels,
        datasets: [
            {
                label: 'รายรับ',
                data: dailyData.map(d => d.income),
                borderColor: 'rgb(76, 175, 80)',
                backgroundColor: 'rgba(76, 175, 80, 0.1)',
                tension: 0.4,
                cubicInterpolationMode: 'monotone' as const,
                fill: true
            },
            {
                label: 'รายจ่าย',
                data: dailyData.map(d => d.expense),
                borderColor: 'rgb(244, 67, 54)',
                backgroundColor: 'rgba(244, 67, 54, 0.1)',
                tension: 0.4,
                cubicInterpolationMode: 'monotone' as const,
                fill: true
            },
            {
                label: 'กำไร',
                data: dailyData.map(d => d.profit),
                borderColor: 'rgb(33, 150, 243)',
                backgroundColor: 'rgba(33, 150, 243, 0.1)',
                tension: 0.4,
                cubicInterpolationMode: 'monotone' as const,
                fill: true
            }
        ]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top' as const,
                labels: {
                    color: theme.palette.text.primary
                }
            },
            title: {
                display: false,
            },
            tooltip: {
                callbacks: {
                    label: function (context: TooltipItem<'line'>) {
                        let label = context.dataset.label || '';
                        if (label) {
                            label += ': ';
                        }
                        if (context.parsed.y !== null) {
                            label += '฿' + context.parsed.y.toLocaleString();
                        }
                        return label;
                    }
                }
            }
        },
        scales: {
            x: {
                ticks: {
                    color: theme.palette.text.secondary
                },
                grid: {
                    color: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
                }
            },
            y: {
                beginAtZero: true,
                ticks: {
                    color: theme.palette.text.secondary,
                    callback: function (value: string | number) {
                        return '฿' + Number(value).toLocaleString();
                    }
                },
                grid: {
                    color: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
                }
            }
        }
    };

    const chartTitle = isHourlyData
        ? 'แนวโน้มรายรับ-รายจ่าย-กำไร (รายชั่วโมง)'
        : isMonthlyData
            ? 'แนวโน้มรายรับ-รายจ่าย-กำไร (รายเดือน)'
            : 'แนวโน้มรายรับ-รายจ่าย-กำไร (รายวัน)';

    return (
        <Card sx={{ border: 'none' }}>
            <CardContent>
                <Typography variant="h6" gutterBottom>
                    {chartTitle}
                </Typography>
                <div style={{ height: '400px' }}>
                    <Line data={data} options={options} />
                </div>
            </CardContent>
        </Card>
    );
};

export default TrendChart;
