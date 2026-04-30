import React, { useCallback, useMemo, useState } from 'react';
import {
    Box,
    Button,
    Chip,
    FormControl,
    Grid2,
    InputLabel,
    MenuItem,
    Select,
    TextField,
    Typography,
} from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import { startOfMonth } from 'date-fns';
import { th } from 'date-fns/locale';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import dayjs from 'dayjs';
import 'dayjs/locale/th';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import { cleanCellValue } from '@/utils/dataExport';
import {
    PageDto,
    PageOptionsDto,
    VehicleOccupancyPageOptionsDto,
    VehicleOccupancyRowDto,
    VehicleOccupancyStatusFilter,
} from '@hms/shared';

interface VehicleOccupancyTableProps {
    refreshTrigger?: number;
    onFetchData: (params: VehicleOccupancyPageOptionsDto) => Promise<PageDto<VehicleOccupancyRowDto>>;
    onRefresh?: () => void;
}

const VehicleOccupancyTable: React.FC<VehicleOccupancyTableProps> = ({
    refreshTrigger: externalRefreshTrigger = 0,
    onFetchData,
    onRefresh,
}) => {
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Search state (UI state - not yet applied)
    const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
    const [endDate, setEndDate] = useState<Date | null>(new Date());
    const [status, setStatus] = useState<VehicleOccupancyStatusFilter>(VehicleOccupancyStatusFilter.ALL);
    const [q, setQ] = useState('');

    // Active filters (actually applied to query)
    const [activeStartDate, setActiveStartDate] = useState<Date | null>(startOfMonth(new Date()));
    const [activeEndDate, setActiveEndDate] = useState<Date | null>(new Date());
    const [activeStatus, setActiveStatus] = useState<VehicleOccupancyStatusFilter>(VehicleOccupancyStatusFilter.ALL);
    const [activeQ, setActiveQ] = useState('');

    const handleSearch = () => {
        setActiveStartDate(startDate);
        setActiveEndDate(endDate);
        setActiveStatus(status);
        setActiveQ(q.trim());
        setRefreshTrigger(prev => prev + 1);
        onRefresh?.();
    };

    const fetchData = useCallback(async (pageOptions: PageOptionsDto): Promise<PageDto<VehicleOccupancyRowDto>> => {
        return await onFetchData({
            page: pageOptions.page,
            take: pageOptions.take,
            startDate: activeStartDate ? dayjs(activeStartDate).format('YYYY-MM-DD') : undefined,
            endDate: activeEndDate ? dayjs(activeEndDate).format('YYYY-MM-DD') : undefined,
            status: activeStatus,
            q: activeQ || undefined,
        } as VehicleOccupancyPageOptionsDto);
    }, [onFetchData, activeStartDate, activeEndDate, activeStatus, activeQ]);

    const combinedRefreshTrigger = externalRefreshTrigger + refreshTrigger;

    const columns: TableColumn<VehicleOccupancyRowDto>[] = useMemo(() => ([
        {
            id: 'licensePlate',
            label: 'ป้ายทะเบียน',
            minWidth: 160,
            render: (row) => (
                <Typography variant="body2" fontWeight={700}>
                    {row.licensePlate || '-'}
                </Typography>
            ),
        },
        {
            id: 'roomNumber',
            label: 'ห้อง',
            minWidth: 110,
            render: (row) => (
                row.roomNumber
                    ? <Chip size="small" label={`ห้อง ${row.roomNumber}`} />
                    : <Typography variant="body2" color="text.secondary">-</Typography>
            ),
        },
        {
            id: 'guestName',
            label: 'ลูกค้า',
            minWidth: 180,
            render: (row) => (
                <Box>
                    <Typography variant="body2">{row.guestName || '-'}</Typography>
                    {!!row.guestPhone && (
                        <Typography variant="caption" color="text.secondary">
                            {row.guestPhone}
                        </Typography>
                    )}
                </Box>
            ),
        },
        {
            id: 'checkinTime',
            label: 'เวลาเข้า',
            minWidth: 170,
            render: (row) => (
                <Box>
                    <Typography variant="body2">
                        {dayjs(row.checkinTime).locale('th').format('DD MMM YYYY')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {dayjs(row.checkinTime).format('HH:mm')} น.
                    </Typography>
                </Box>
            ),
        },
        {
            id: 'checkoutTime',
            label: 'เวลาออก',
            minWidth: 170,
            render: (row) => (
                row.checkoutTime
                    ? (
                        <Box>
                            <Typography variant="body2">
                                {dayjs(row.checkoutTime).locale('th').format('DD MMM YYYY')}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {dayjs(row.checkoutTime).format('HH:mm')} น.
                            </Typography>
                        </Box>
                    )
                    : <Typography variant="body2" color="text.secondary">-</Typography>
            ),
        },
        {
            id: 'status',
            label: 'สถานะ',
            minWidth: 110,
            render: (row) => (
                row.status === 'inside'
                    ? <Chip size="small" color="warning" label="ยังอยู่" />
                    : <Chip size="small" color="success" label="ออกแล้ว" />
            ),
        },
    ]), []);

    return (
        <ServerTable
            columns={columns}
            fetchData={fetchData}
            refreshTrigger={combinedRefreshTrigger}
            enableExport
            exportPlacement="filters"
            exportFileName="vehicle-occupancy"
            exportTitle="รายงานรถเข้า-ออก"
            formatExportRow={(row) => ({
                'ป้ายทะเบียน': cleanCellValue(row.licensePlate || ''),
                'ห้อง': cleanCellValue(row.roomNumber ? `ห้อง ${row.roomNumber}` : ''),
                'ลูกค้า': cleanCellValue(row.guestName || ''),
                'เบอร์โทร': cleanCellValue(row.guestPhone || ''),
                'เวลาเข้า': cleanCellValue(dayjs(row.checkinTime).format('DD/MM/YYYY HH:mm')),
                'เวลาออก': cleanCellValue(row.checkoutTime ? dayjs(row.checkoutTime).format('DD/MM/YYYY HH:mm') : ''),
                'สถานะ': cleanCellValue(row.status === 'inside' ? 'ยังอยู่' : 'ออกแล้ว'),
            })}
            filters={({ exportButton }) => (
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                    <Grid2 container spacing={{ xs: 1, md: 2 }} sx={{ mb: { xs: 2, md: 3 }, alignItems: 'flex-end' }}>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <DatePicker
                                label="ตั้งแต่วันที่"
                                value={startDate}
                                onChange={(newValue) => setStartDate(newValue)}
                                slotProps={{ textField: { fullWidth: true, size: 'medium' } }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                            <DatePicker
                                label="ถึงวันที่"
                                value={endDate}
                                onChange={(newValue) => setEndDate(newValue)}
                                slotProps={{ textField: { fullWidth: true, size: 'medium' } }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
                            <FormControl fullWidth size="medium">
                                <InputLabel id="vehicle-occupancy-status-label">สถานะ</InputLabel>
                                <Select
                                    labelId="vehicle-occupancy-status-label"
                                    value={status}
                                    label="สถานะ"
                                    onChange={(e) => setStatus(e.target.value as VehicleOccupancyStatusFilter)}
                                >
                                    <MenuItem value={VehicleOccupancyStatusFilter.ALL}>ทั้งหมด</MenuItem>
                                    <MenuItem value={VehicleOccupancyStatusFilter.INSIDE}>ยังอยู่</MenuItem>
                                    <MenuItem value={VehicleOccupancyStatusFilter.EXITED}>ออกแล้ว</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6, md: 4 }}>
                            <TextField
                                label="ค้นหา"
                                placeholder="ป้ายทะเบียน/ห้อง/ชื่อลูกค้า/เบอร์"
                                size="medium"
                                fullWidth
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSearch();
                                }}
                            />
                        </Grid2>
                        <Grid2
                            size={{ xs: 12, sm: 12, md: 12 }}
                            sx={{
                                display: 'flex',
                                justifyContent: { xs: 'flex-start', md: 'flex-end' },
                                gap: 1,
                                flexWrap: 'wrap',
                                flexDirection: { xs: 'column', sm: 'row' },
                                alignItems: { xs: 'stretch', sm: 'center' },
                            }}
                        >
                            <Button
                                variant="contained"
                                startIcon={<SearchIcon />}
                                onClick={handleSearch}
                                sx={{
                                    minWidth: { xs: 0, md: 100 },
                                    width: { xs: '100%', sm: 'auto' },
                                    alignSelf: { xs: 'stretch', sm: 'auto' },
                                }}
                            >
                                ค้นหา
                            </Button>
                            {exportButton}
                        </Grid2>
                    </Grid2>
                </LocalizationProvider>
            )}
        />
    );
};

export default VehicleOccupancyTable;

