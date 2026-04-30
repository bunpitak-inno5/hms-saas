import React, { useState, useCallback } from 'react';
import { observer } from 'mobx-react-lite';
import {
    Button,
    Chip,
    Typography,
    TextField,
    MenuItem,
    Grid2,
    Autocomplete
} from '@mui/material';
import {
    Search as SearchIcon,
} from '@mui/icons-material';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import type { AuditLog } from '@/features/Reports/Services/reportsService';
import { ServerTable, Column as TableColumn } from '@/components/common/ServerTable';
import { PageOptionsDto, PageDto, AuditLogPageOptionsDto, Order } from '@hms/shared';
import dayjs from 'dayjs';
import { usersStore } from '@/stores/usersStore';
import type { UserResponseDto } from '@hms/shared';
import { cleanCellValue } from '@/utils/dataExport';
import { AUDIT_FEATURE_OPTIONS, getAuditFeatureLabel, getAuditFeatureQueryCandidates } from './auditFeatureMapping';


interface AuditLogTableProps {
    refreshTrigger?: number;
    onRowClick?: (auditLog: AuditLog) => void;
    onFetchData: (params: AuditLogPageOptionsDto) => Promise<PageDto<AuditLog>>;
}

const AuditLogTable: React.FC<AuditLogTableProps> = observer(({
    refreshTrigger: externalRefreshTrigger = 0,
    onRowClick,
    onFetchData
}) => {
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const today = new Date();

    // Search state — default: วันนี้วันเดียว
    const [startDate, setStartDate] = useState<Date | null>(today);
    const [endDate, setEndDate] = useState<Date | null>(today);
    const [filterType, setFilterType] = useState('');
    const [filterFeature, setFilterFeature] = useState('');
    const [filterUser, setFilterUser] = useState<UserResponseDto | null>({ id: '', name: 'ทั้งหมด', email: '' } as UserResponseDto);

    // Active filters
    const [activeFilters, setActiveFilters] = useState({
        startDate: format(today, 'yyyy-MM-dd'),
        endDate: format(today, 'yyyy-MM-dd'),
        type: '',
        feature: '',
        userId: '',
    });

    const handleSearch = () => {
        setActiveFilters({
            startDate: startDate ? format(startDate, 'yyyy-MM-dd') : '',
            endDate: endDate ? format(endDate, 'yyyy-MM-dd') : '',
            type: filterType,
            feature: filterFeature,
            userId: filterUser?.id || '',
        });
        setRefreshTrigger(prev => prev + 1);
    };

    const fetchData = useCallback(async (pageOptions: PageOptionsDto): Promise<PageDto<AuditLog>> => {
        const baseParams = {
            ...pageOptions,
            order: Order.DESC,
            orderBy: 'createdAt',
            startDate: activeFilters.startDate || undefined,
            endDate: activeFilters.endDate || undefined,
            type: (activeFilters.type as 'create' | 'update' | 'delete') || undefined,
            userId: activeFilters.userId || undefined,
            skip: ((pageOptions.page || 1) - 1) * (pageOptions.take || 10),
        } as AuditLogPageOptionsDto;

        const rawFeature = activeFilters.feature?.trim();
        if (!rawFeature) {
            return await onFetchData(baseParams);
        }
        const candidates = getAuditFeatureQueryCandidates(rawFeature);

        // Only retry on first page to avoid breaking pagination semantics
        const shouldRetry = (pageOptions.page || 1) === 1 && candidates.length > 1;

        let lastResult: PageDto<AuditLog> | null = null;
        for (const feature of candidates) {
            const result = await onFetchData({
                ...baseParams,
                feature: feature || undefined,
            } as AuditLogPageOptionsDto);
            lastResult = result;

            if (!shouldRetry) return result;
            if ((result.meta?.itemCount ?? 0) > 0) return result;
        }

        return lastResult as PageDto<AuditLog>;
    }, [activeFilters, onFetchData]);

    // Combine external and internal refresh triggers
    const combinedRefreshTrigger = externalRefreshTrigger + refreshTrigger;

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

    const columns: TableColumn<AuditLog>[] = [
        {
            id: 'createdAt',
            label: 'วันที่',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2">
                    {dayjs(row.createdAt).format('DD/MM/YYYY HH:mm')}
                </Typography>
            ),
        },
        {
            id: 'type',
            label: 'การกระทำ',
            minWidth: 100,
            render: (row) => (
                <Chip
                    label={getTypeLabel(row.type)}
                    color={getTypeColor(row.type)}
                    size="small"
                    variant="outlined"
                />
            ),
        },
        {
            id: 'feature',
            label: 'ฟีเจอร์',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2">
                    {getAuditFeatureLabel(row.feature)}
                </Typography>
            ),
        },
        {
            id: 'createdBy',
            label: 'ผู้ดำเนินการ',
            minWidth: 150,
            render: (row) => (
                <Typography variant="body2">
                    {row.createdBy}
                </Typography>
            ),
        },
        // {
        //     id: 'details',
        //     label: 'รายละเอียด',
        //     minWidth: 250,
        //     render: (row) => (
        //         <Typography
        //             variant="body2"
        //             sx={{
        //                 maxWidth: 250,
        //                 overflow: 'hidden',
        //                 textOverflow: 'ellipsis',
        //                 whiteSpace: 'nowrap'
        //             }}
        //         >
        //             {row.details ? JSON.stringify(row.details) : '-'}
        //         </Typography>
        //     ),
        // },
    ];

    return (
        <ServerTable
            columns={columns}
            fetchData={fetchData}
            refreshTrigger={combinedRefreshTrigger}
            onRowClick={onRowClick}
            enableExport
            exportPlacement="filters"
            exportFileName="audit-logs"
            exportTitle="บันทึกการใช้งาน"
            formatExportRow={(row) => ({
                'วันที่': cleanCellValue(dayjs(row.createdAt).format('DD/MM/YYYY HH:mm')),
                'การกระทำ': cleanCellValue(getTypeLabel(row.type)),
                'ฟีเจอร์': cleanCellValue(getAuditFeatureLabel(row.feature)),
                'ผู้ดำเนินการ': cleanCellValue(row.createdBy),
            })}
            filters={({ exportButton }) => (
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                    {/* Row 1: 3 filters (stay 3 columns on sm+) */}
                    <Grid2 container spacing={{ xs: 1, md: 2 }} sx={{ mb: { xs: 1.25, md: 2 }, alignItems: 'flex-end' }}>
                        <Grid2 size={{ xs: 12, sm: 4, md: 4 }}>
                            <DatePicker
                                label="ตั้งแต่วันที่"
                                value={startDate}
                                onChange={(newValue) => setStartDate(newValue)}
                                slotProps={{ textField: { fullWidth: true, size: 'medium' } }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 4, md: 4 }}>
                            <DatePicker
                                label="ถึงวันที่"
                                value={endDate}
                                onChange={(newValue) => setEndDate(newValue)}
                                slotProps={{ textField: { fullWidth: true, size: 'medium' } }}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 4, md: 4 }}>
                            <TextField
                                select
                                label="การกระทำ"
                                fullWidth
                                size="medium"
                                value={filterType}
                                onChange={(e) => setFilterType(e.target.value)}
                                SelectProps={{ displayEmpty: true }}
                                InputLabelProps={{ shrink: true }}
                            >
                                <MenuItem value="">ทั้งหมด</MenuItem>
                                <MenuItem value="create">สร้าง</MenuItem>
                                <MenuItem value="update">แก้ไข</MenuItem>
                                <MenuItem value="delete">ลบ</MenuItem>
                            </TextField>
                        </Grid2>
                    </Grid2>

                    {/* Row 2: 2 filters + actions */}
                    <Grid2 container spacing={{ xs: 1, md: 2 }} sx={{ mb: { xs: 2, md: 3 }, alignItems: 'flex-end' }}>
                        <Grid2 size={{ xs: 12, sm: 4, md: 4 }}>
                            <TextField
                                select
                                label="ฟีเจอร์"
                                fullWidth
                                size="medium"
                                value={filterFeature}
                                onChange={(e) => setFilterFeature(e.target.value)}
                                SelectProps={{ displayEmpty: true }}
                                InputLabelProps={{ shrink: true }}
                            >
                                <MenuItem value="">ทั้งหมด</MenuItem>
                                {AUDIT_FEATURE_OPTIONS.map((feature) => (
                                    <MenuItem key={feature.value} value={feature.value}>
                                        {feature.label}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 4, md: 4 }}>
                            <Autocomplete
                                options={[{ id: '', name: 'ทั้งหมด', email: '' } as UserResponseDto, ...usersStore.users]}
                                value={filterUser}
                                onChange={(_, newValue) => setFilterUser(newValue)}
                                getOptionLabel={(option) => option?.name}
                                sx={{ width: '100%' }}
                                renderOption={(props, option) => (
                                    <li {...props} key={option.id || 'all'}>
                                        <div>
                                            <Typography variant="body2">{option.name}</Typography>
                                            {option.email && (
                                                <Typography variant="caption" color="text.secondary">
                                                    {option.email}
                                                </Typography>
                                            )}
                                        </div>
                                    </li>
                                )}
                                renderInput={(params) => (
                                    <TextField
                                        {...params}
                                        label="ผู้ดำเนินการ"
                                        placeholder="เลือกผู้ดำเนินการ"
                                        fullWidth
                                        size="medium"
                                    />
                                )}
                                isOptionEqualToValue={(option, value) => option?.id === value.id}
                            />
                        </Grid2>
                        <Grid2
                            size={{ xs: 12, sm: 4, md: 4 }}
                            sx={{
                                display: 'flex',
                                justifyContent: { xs: 'flex-start', md: 'flex-end' },
                                gap: 1,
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
});

export default AuditLogTable;
