import React, { useEffect, useState, useCallback } from 'react';
import {
    Box,
    Typography,
    Card,
    CardContent,
    alpha,
    Skeleton,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Grid2';
import {
    TrendingUp,
    TrendingDown,
    AttachMoney,
    ShowChart,
    Hotel as HotelIcon,
    Login as LoginIcon,
    Logout as LogoutIcon,
    MeetingRoom as MeetingRoomIcon,
} from '@mui/icons-material';
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip as ChartTooltip,
    Legend as ChartLegend,
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { startOfMonth, subMonths, startOfYear, subYears } from 'date-fns';

import PeriodSelector, { PeriodType } from '@/components/common/PeriodSelector';
import TrendChart from '@/components/Reports/RevenueReport/TrendChart';
import RevenueVsStaysChart from '@/components/Reports/RevenueReport/RevenueVsStaysChart';
import type { RevenueReportQueryDto, RevenueReportResponseDto } from '@hms/shared';
import type { DashboardStats } from '@/stores/dashboardStore';
import { STATUS_OPTIONS } from '@/constants/FrontDesk/roomStatus';

ChartJS.register(ArcElement, ChartTooltip, ChartLegend);

// ======================================================
// Types
// ======================================================

interface RoomStatsSummary {
    total: number;
    vacant: number;
    occupied: number;
    pending_cleaning: number;
    cleaning: number;
    maintenance: number;
    occupancyRate: number;
}

interface ExecutiveDashboardViewProps {
    roomStats: RoomStatsSummary;
    stats: DashboardStats;
    onFetchReport: (query: RevenueReportQueryDto) => Promise<RevenueReportResponseDto | null>;
}

// ======================================================
// Helpers
// ======================================================

const formatDateStr = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const formatPeriodBadge = (type: PeriodType, start: Date, end: Date): string => {
    const labels: Record<string, string> = {
        today: 'วันนี้',
        thisMonth: 'เดือนนี้',
        lastMonth: 'เดือนที่แล้ว',
        last3Months: '3 เดือนล่าสุด',
        thisYear: 'ปีนี้',
        lastYear: 'ปีที่แล้ว',
    };
    if (type !== 'custom') return labels[type] ?? type;
    const fmt = (d: Date) =>
        d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
    return `${fmt(start)} – ${fmt(end)}`;
};

const formatCurrency = (amount: number): string =>
    new Intl.NumberFormat('th-TH', {
        style: 'currency',
        currency: 'THB',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);

// ======================================================
// Executive Dashboard View
// ======================================================

const ExecutiveDashboardView: React.FC<ExecutiveDashboardViewProps> = ({
    roomStats,
    stats,
    onFetchReport,
}) => {
    const theme = useTheme();

    const [periodType, setPeriodType] = useState<PeriodType>('thisMonth');
    const [startDate, setStartDate] = useState<Date>(startOfMonth(new Date()));
    const [endDate, setEndDate] = useState<Date>(new Date());
    const [reportData, setReportData] = useState<RevenueReportResponseDto | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const predefinedOptions = [
        { value: 'today', label: 'วันนี้' },
        { value: 'thisMonth', label: 'เดือนนี้' },
        { value: 'lastMonth', label: 'เดือนที่แล้ว' },
        { value: 'last3Months', label: '3 เดือนล่าสุด' },
        { value: 'thisYear', label: 'ปีนี้' },
        { value: 'lastYear', label: 'ปีที่แล้ว' },
    ];

    const fetchReport = useCallback(async (query: RevenueReportQueryDto) => {
        setIsLoading(true);
        try {
            const data = await onFetchReport(query);
            setReportData(data);
        } catch {
            setReportData(null);
        } finally {
            setIsLoading(false);
        }
    }, [onFetchReport]);

    useEffect(() => {
        fetchReport({
            startDate: formatDateStr(startDate),
            endDate: formatDateStr(endDate),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handlePeriodTypeChange = (type: PeriodType) => {
        let newStart: Date;
        let newEnd: Date = new Date();

        switch (type) {
            case 'today':
                newStart = new Date();
                newStart.setHours(0, 0, 0, 0);
                newEnd = new Date();
                newEnd.setHours(23, 59, 59, 999);
                break;
            case 'thisMonth':
                newStart = startOfMonth(new Date());
                break;
            case 'lastMonth':
                newStart = startOfMonth(subMonths(new Date(), 1));
                newEnd = new Date(newStart.getFullYear(), newStart.getMonth() + 1, 0);
                break;
            case 'last3Months':
                newStart = startOfMonth(subMonths(new Date(), 2));
                break;
            case 'thisYear':
                newStart = startOfYear(new Date());
                break;
            case 'lastYear':
                newStart = startOfYear(subYears(new Date(), 1));
                newEnd = new Date(newStart.getFullYear(), 11, 31);
                break;
            default:
                return;
        }

        setPeriodType(type);
        setStartDate(newStart);
        setEndDate(newEnd);
        fetchReport({ startDate: formatDateStr(newStart), endDate: formatDateStr(newEnd) });
    };

    const handleApplyCustomRange = (from: string | undefined, to: string | undefined) => {
        if (from && to) {
            const fromDate = new Date(from);
            const toDate = new Date(to);
            if (from === to) {
                fromDate.setHours(0, 0, 0, 0);
                toDate.setHours(23, 59, 59, 999);
            }
            setPeriodType('custom');
            setStartDate(fromDate);
            setEndDate(toDate);
            fetchReport({ startDate: from, endDate: to });
        }
    };

    // ---- Data derivations ----
    const summary = reportData?.summary ?? null;
    const dailyData = reportData?.dailyData ?? [];

    // ---- Status colors from room management constants ----
    const statusColor = Object.fromEntries(STATUS_OPTIONS.map(s => [s.value, s.color])) as Record<string, string>;

    // ---- Card definitions ----
    const financialCards = [
        {
            title: 'รายรับรวม',
            value: summary ? formatCurrency(summary.totalIncome) : null,
            icon: <TrendingUp />,
            color: '#10b981',
        },
        {
            title: 'รายจ่ายรวม',
            value: summary ? formatCurrency(summary.totalExpense) : null,
            icon: <TrendingDown />,
            color: '#ef4444',
        },
        {
            title: 'กำไรสุทธิ',
            value: summary ? formatCurrency(summary.netProfit) : null,
            icon: <AttachMoney />,
            color: summary && summary.netProfit >= 0 ? '#3b82f6' : '#ef4444',
        },
        {
            title: 'อัตรากำไร',
            value: summary ? `${summary.profitMargin.toFixed(1)}%` : null,
            icon: <ShowChart />,
            color: '#8b5cf6',
        },
    ];

    const liveCards = [
        {
            title: 'อัตราการเข้าพัก',
            value: `${roomStats.occupancyRate.toFixed(1)}%`,
            icon: <MeetingRoomIcon />,
            color: statusColor.occupied,
            badge: 'ตอนนี้',
        },
        {
            title: 'ห้องว่าง / ทั้งหมด',
            value: `${roomStats.vacant} / ${roomStats.total}`,
            icon: <HotelIcon />,
            color: statusColor.vacant,
            badge: 'ตอนนี้',
        },
        {
            title: 'เช็คอินวันนี้',
            value: `${stats.todayCheckIns} ครั้ง`,
            icon: <LoginIcon />,
            color: '#10b981',
            badge: 'วันนี้',
        },
        {
            title: 'เช็คเอาท์วันนี้',
            value: `${stats.todayCheckOuts} ครั้ง`,
            icon: <LogoutIcon />,
            color: '#f59e0b',
            badge: 'วันนี้',
        },
    ];

    // ---- Donut chart data ----
    const donutData = {
        labels: ['มีแขก', 'ห้องว่าง', 'รอทำความสะอาด', 'กำลังทำความสะอาด', 'ซ่อมแซม'],
        datasets: [
            {
                data: [
                    roomStats.occupied,
                    roomStats.vacant,
                    roomStats.pending_cleaning,
                    roomStats.cleaning,
                    roomStats.maintenance,
                ],
                backgroundColor: [
                    statusColor.occupied,
                    statusColor.vacant,
                    statusColor.pending_cleaning,
                    statusColor.cleaning,
                    statusColor.maintenance,
                ],
                borderColor: theme.palette.background.paper,
                borderWidth: 3,
                hoverOffset: 6,
            },
        ],
    };

    const donutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom' as const,
                labels: {
                    color: theme.palette.text.primary,
                    padding: 8,
                    font: { size: 11 },
                    boxWidth: 10,
                    boxHeight: 10,
                },
            },
            tooltip: {
                callbacks: {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    label: (ctx: any) => ` ${ctx.label}: ${ctx.parsed} ห้อง`,
                },
            },
        },
        cutout: '65%',
    };

    // ---- Shared card style ----
    const cardSx = {
        height: '100%',
        display: 'flex',
        flexDirection: 'column' as const,
        bgcolor: 'background.paper',
        border: 'none',
        boxShadow: 'none',
        borderRadius: 2,
        transition: 'all 0.2s',
        '&:hover': {
            bgcolor: (t: { palette: { mode: string; }; }) =>
                t.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : '#FAFBFD',
            transform: 'translateY(-2px)',
            boxShadow: (t: { palette: { mode: string; }; }) =>
                t.palette.mode === 'dark'
                    ? '0 4px 12px rgba(0,0,0,0.3)'
                    : '0 4px 12px rgba(0,0,0,0.08)',
        },
    } as const;

    const gap = { xs: 1, sm: 1.25, md: 2 } as const;

    const statLabelSx = {
        fontSize: { xs: '0.6875rem', sm: '0.75rem' },
        mb: 0.75,
        lineHeight: 1.35,
    } as const;
    const statValueSx = {
        fontWeight: 700,
        fontSize: { xs: '1rem', sm: '1.15rem', md: '1.25rem' },
        lineHeight: 1.2,
        fontVariantNumeric: 'tabular-nums' as const,
        m: 0,
    } as const;
    const iconBoxSx = {
        width: { xs: 36, sm: 40 },
        height: { xs: 36, sm: 40 },
        borderRadius: 1.5,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        '& svg': { fontSize: { xs: 19, sm: 22 } },
    } as const;
    const cardContentSx = {
        flex: 1,
        display: 'flex',
        flexDirection: 'column' as const,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 0,
        p: { xs: 1.25, md: 2.5 },
        '&:last-child': { pb: { xs: 1.25, md: 2.5 } },
    } as const;

    // ── Section header style ──────────────────────────────────
    const sectionHeaderSx = {
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        mb: { xs: 1.25, md: 1.75 },
    } as const;

    const sectionTitleSx = {
        fontWeight: 700,
        fontSize: { xs: '0.8125rem', sm: '0.875rem' },
        color: 'text.secondary',
        letterSpacing: '0.04em',
        textTransform: 'uppercase' as const,
        lineHeight: 1,
    };

    const sectionDividerSx = {
        flex: 1,
        height: '1px',
        bgcolor: 'divider',
        borderRadius: 1,
    };

    const sectionBadgeSx = (color: string) => ({
        display: 'inline-flex',
        alignItems: 'center',
        px: 1,
        py: 0.25,
        borderRadius: 1,
        bgcolor: alpha(color, 0.1),
        color: color,
        fontSize: '0.6875rem',
        fontWeight: 700,
        letterSpacing: '0.04em',
        flexShrink: 0,
    });

    return (
        <Box sx={{ pt: 0 }}>

            {/* ═══════════════════════════════════════════════════════
                SECTION 1 — ข้อมูลสด (ปัจจุบัน)
            ════════════════════════════════════════════════════════ */}
            <Box sx={{ mb: { xs: 2.5, md: 3.5 } }}>
                <Box sx={sectionHeaderSx}>
                    <Typography sx={sectionTitleSx}>สถานะปัจจุบัน</Typography>
                    <Box sx={sectionBadgeSx('#10b981')}>LIVE</Box>
                    <Box sx={sectionDividerSx} />
                </Box>

                <Grid container spacing={gap} alignItems="stretch">
                    {/* Live stat cards */}
                    <Grid size={{ xs: 12, md: 7 }}>
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(2, 1fr)' },
                                gap,
                                height: '100%',
                            }}
                        >
                            {liveCards.map((card, i) => (
                                <Card key={i} sx={cardSx}>
                                    <CardContent sx={cardContentSx}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 1.5 }, width: '100%' }}>
                                            <Box sx={{ ...iconBoxSx, bgcolor: alpha(card.color, 0.1), color: card.color }}>
                                                {card.icon}
                                            </Box>
                                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                                <Typography variant="body2" color="text.secondary" sx={statLabelSx}>
                                                    {card.title}
                                                </Typography>
                                                <Typography component="p" sx={{ ...statValueSx, color: card.color }}>
                                                    {card.value}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </CardContent>
                                </Card>
                            ))}
                        </Box>
                    </Grid>

                    {/* Room Status Donut */}
                    <Grid size={{ xs: 12, md: 5 }}>
                        <Card sx={{ ...cardSx, height: '100%', '&:hover': { ...cardSx['&:hover'], transform: 'none' } }}>
                            <CardContent
                                sx={{
                                    p: { xs: 1.5, md: 2 },
                                    '&:last-child': { pb: { xs: 1.5, md: 2 } },
                                    display: 'flex',
                                    flexDirection: 'column',
                                    height: '100%',
                                }}
                            >
                                <Typography
                                    variant="subtitle2"
                                    sx={{ fontWeight: 700, fontSize: { xs: '0.875rem', md: '0.9375rem' }, mb: 1.5 }}
                                >
                                    สถานะห้องพักทั้งหมด
                                </Typography>

                                {roomStats.total === 0 ? (
                                    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 220 }}>
                                        <Typography variant="body2" color="text.secondary">ไม่มีข้อมูลห้อง</Typography>
                                    </Box>
                                ) : (
                                    <Box sx={{ position: 'relative', flex: 1, minHeight: 135 }}>
                                        <Doughnut data={donutData} options={donutOptions} />
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                top: '38%',
                                                left: '50%',
                                                transform: 'translate(-50%, -50%)',
                                                textAlign: 'center',
                                                pointerEvents: 'none',
                                            }}
                                        >
                                            <Typography sx={{ fontWeight: 700, fontSize: { xs: '1.1rem', md: '1.35rem' }, lineHeight: 1, color: 'text.primary' }}>
                                                {roomStats.total}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.625rem' }}>
                                                ห้องทั้งหมด
                                            </Typography>
                                        </Box>
                                    </Box>
                                )}

                                {roomStats.total > 0 && (
                                    <Box sx={{ mt: 1.5 }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                            <Typography variant="caption" color="text.secondary">อัตราการเข้าพัก</Typography>
                                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#10b981' }}>
                                                {roomStats.occupancyRate.toFixed(1)}%
                                            </Typography>
                                        </Box>
                                        <Box sx={{ height: 7, borderRadius: 4, bgcolor: alpha('#10b981', 0.15), overflow: 'hidden' }}>
                                            <Box sx={{ height: '100%', width: `${Math.min(roomStats.occupancyRate, 100)}%`, bgcolor: '#10b981', borderRadius: 4, transition: 'width 0.6s ease' }} />
                                        </Box>
                                    </Box>
                                )}
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            </Box>

            {/* ═══════════════════════════════════════════════════════
                SECTION 2 — ข้อมูลตามช่วงเวลา
            ════════════════════════════════════════════════════════ */}
            <Box>
                {/* Section header + PeriodSelector คุมทั้ง section นี้ */}
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        alignItems: { xs: 'flex-start', sm: 'center' },
                        gap: { xs: 1.25, sm: 2 },
                        mb: { xs: 1.25, md: 1.75 },
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: 1, minWidth: 0 }}>
                        <Typography sx={sectionTitleSx}>ข้อมูลตามช่วงเวลา</Typography>
                        <Box sx={sectionBadgeSx('#3b82f6')}>{formatPeriodBadge(periodType, startDate, endDate)}</Box>
                        <Box sx={{ ...sectionDividerSx, display: { xs: 'none', sm: 'block' } }} />
                    </Box>
                    <Box sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' }, width: { xs: '100%', sm: 'auto' } }}>
                        <PeriodSelector
                            predefinedOptions={predefinedOptions}
                            selectedPeriodType={periodType}
                            onPeriodTypeChange={handlePeriodTypeChange}
                            onApplyCustomRange={handleApplyCustomRange}
                        />
                    </Box>
                </Box>

                {/* Financial KPI Cards */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
                        gap,
                        mb: gap,
                    }}
                >
                    {financialCards.map((card, i) => (
                        <Card key={i} sx={cardSx}>
                            <CardContent sx={cardContentSx}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 1.5 }, width: '100%' }}>
                                    <Box sx={{ ...iconBoxSx, bgcolor: alpha(card.color, 0.1), color: card.color }}>
                                        {card.icon}
                                    </Box>
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography variant="body2" color="text.secondary" sx={statLabelSx}>
                                            {card.title}
                                        </Typography>
                                        {isLoading || !card.value ? (
                                            <Skeleton variant="text" width="70%" height={28} />
                                        ) : (
                                            <Typography component="p" sx={{ ...statValueSx, color: card.color }}>
                                                {card.value}
                                            </Typography>
                                        )}
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    ))}
                </Box>

                {/* Charts */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap }}>
                    {/* Revenue Trend */}
                    {isLoading ? (
                        <Card sx={{ ...cardSx, '&:hover': {} }}>
                            <CardContent sx={{ p: { xs: 1.5, md: 2.25 } }}>
                                <Skeleton variant="text" width={200} height={28} sx={{ mb: 1 }} />
                                <Skeleton variant="rectangular" height={360} sx={{ borderRadius: 1 }} />
                            </CardContent>
                        </Card>
                    ) : (
                        <TrendChart dailyData={dailyData} />
                    )}

                    {/* Revenue vs Stays */}
                    {isLoading ? (
                        <Card sx={{ ...cardSx, '&:hover': {} }}>
                            <CardContent sx={{ p: { xs: 1.5, md: 2.25 } }}>
                                <Skeleton variant="text" width={260} height={28} sx={{ mb: 1 }} />
                                <Skeleton variant="rectangular" height={360} sx={{ borderRadius: 1 }} />
                            </CardContent>
                        </Card>
                    ) : (
                        <RevenueVsStaysChart dailyData={dailyData} />
                    )}
                </Box>
            </Box>
        </Box>
    );
};

export default ExecutiveDashboardView;
