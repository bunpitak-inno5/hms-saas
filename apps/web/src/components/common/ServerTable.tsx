import React, { useEffect, useState, useCallback } from 'react';
import {
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Paper, TablePagination, TextField, Box, LinearProgress, Typography,
    InputAdornment,
    Card,
    CardContent,
    Divider,
    Button,
    Menu,
    MenuItem
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import InboxIcon from '@mui/icons-material/Inbox';
import GetAppIcon from '@mui/icons-material/GetApp';
import type { PageOptionsDto, PageDto } from '@hms/shared';
import {
    closePdfPrintTarget,
    exportToCsv,
    exportToPdf,
    exportToXlsx,
    openPdfPrintTarget,
    type ExportRow
} from '@/utils/dataExport';

export interface Column<T> {
    id: string;
    label: string;
    minWidth?: number;
    align?: 'right' | 'left' | 'center';
    render?: (row: T) => React.ReactNode;
}

interface ServerTableProps<T> {
    title?: string;
    columns: Column<T>[];
    fetchData: (options: PageOptionsDto) => Promise<PageDto<T>>;
    refreshTrigger?: number;
    initialRowsPerPage?: number;
    filters?: React.ReactNode | ((ctx: { exportButton?: React.ReactNode; }) => React.ReactNode);
    headerActions?: React.ReactNode;
    onRowClick?: (row: T) => void;
    hidePagination?: boolean;
    hideSearch?: boolean;
    compact?: boolean;
    enableExport?: boolean;
    exportPlacement?: 'header' | 'filters';
    exportFileName?: string;
    exportTitle?: string;
    formatExportRow?: (row: T) => ExportRow;
    clientSideFilter?: (row: T) => boolean;
}

export function ServerTable<T extends { id: string | number; }>({
    title,
    columns,
    fetchData,
    refreshTrigger,
    initialRowsPerPage = 10,
    filters,
    headerActions,
    onRowClick,
    hidePagination = false,
    hideSearch = false,
    compact = false,
    enableExport = false,
    exportPlacement = 'header',
    exportFileName,
    exportTitle,
    formatExportRow,
    clientSideFilter
}: ServerTableProps<T>) {
    const [data, setData] = useState<T[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(initialRowsPerPage);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [exportAnchorEl, setExportAnchorEl] = useState<null | HTMLElement>(null);
    const [exportMenuMinWidth, setExportMenuMinWidth] = useState<number | undefined>(undefined);

    const openExportMenu = Boolean(exportAnchorEl);

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            // eslint-disable-next-line @typescript-eslint/no-unused-expressions
            refreshTrigger; // Trigger refresh when this changes
            const result = await fetchData({
                page: page + 1,
                take: rowsPerPage,
                q: search,
            } as PageOptionsDto);
            const safeData = Array.isArray(result?.data) ? result.data : [];
            const safeTotal = typeof result?.meta?.itemCount === 'number' ? result.meta.itemCount : safeData.length;
            if (!Array.isArray(result?.data)) {
                console.warn('[ServerTable] Unexpected response shape (data is not array).', result);
            }
            setData(safeData);
            setTotal(safeTotal);
        } catch (error) {
            console.error('Failed to fetch data', error);
        } finally {
            setLoading(false);
        }
    }, [page, rowsPerPage, search, fetchData, refreshTrigger]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
        setRowsPerPage(+event.target.value);
        setPage(0);
    };

    const resolveExportFileName = () => {
        const base = exportFileName?.trim() || title?.trim() || 'export';
        return base;
    };

    const safeRows = Array.isArray(data) ? data : [];
    const visibleRows = clientSideFilter ? safeRows.filter(clientSideFilter) : safeRows;

    const buildExportRows = useCallback((): ExportRow[] => {
        // Export should follow the currently selected pagination page.
        // So we export only the rows currently loaded in the table.
        const currentRows = visibleRows;
        if (formatExportRow) return currentRows.map(formatExportRow);

        // Fallback: export using column ids
        return currentRows.map((row) => {
            const out: Record<string, unknown> = {};
            for (const col of columns) {
                const record = row as unknown as Record<string, unknown>;
                out[col.label] = record[col.id];
            }
            return out;
        });
    }, [columns, visibleRows, formatExportRow]);

    const handleOpenExportMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
        const el = event.currentTarget;
        setExportAnchorEl(el);
        setExportMenuMinWidth(el.getBoundingClientRect().width);
    };

    const handleCloseExportMenu = () => {
        setExportAnchorEl(null);
    };

    const runExport = async (type: 'csv' | 'xlsx' | 'pdf') => {
        handleCloseExportMenu();
        setExporting(true);

        // For PDF (especially Thai), browsers often require window.open to happen
        // synchronously within the user gesture. Open it before any awaits.
        const printTarget = type === 'pdf' ? openPdfPrintTarget(exportTitle?.trim() || title?.trim() || 'Preparing PDF...') : null;

        try {
            const rows = buildExportRows();
            const name = resolveExportFileName();
            if (type === 'csv') exportToCsv(rows, name);
            if (type === 'xlsx') exportToXlsx(rows, name, exportTitle?.trim() || 'Sheet1');
            if (type === 'pdf') await exportToPdf(rows, name, { title: exportTitle || title }, printTarget);
        } catch (err) {
            // Keep UX minimal: avoid crashing the app on export failures.
            console.error('Export failed', err);
            closePdfPrintTarget(printTarget);
        } finally {
            setExporting(false);
        }
    };

    const isFiltersRenderFn = typeof filters === 'function';
    const shouldPlaceExportInFilters = exportPlacement === 'filters' && isFiltersRenderFn;
    const shouldPlaceExportInHeader = exportPlacement === 'header' || (exportPlacement === 'filters' && !isFiltersRenderFn);

    const exportButton = enableExport ? (
        <>
            <Button
                variant="contained"
                startIcon={<GetAppIcon />}
                onClick={handleOpenExportMenu}
                disabled={exporting || loading}
                sx={{
                    minWidth: { xs: 0, md: 100 },
                    width: { xs: '100%', md: 'auto' },
                    alignSelf: 'flex-end',
                }}
            >
                ดาวน์โหลด
            </Button>
            <Menu
                anchorEl={exportAnchorEl}
                open={openExportMenu}
                onClose={handleCloseExportMenu}
                PaperProps={{
                    sx: {
                        minWidth: exportMenuMinWidth,
                    },
                }}
            >
                <MenuItem onClick={() => void runExport('csv')}>CSV</MenuItem>
                <MenuItem onClick={() => void runExport('xlsx')}>Excel (XLSX)</MenuItem>
                <MenuItem onClick={() => void runExport('pdf')}>PDF</MenuItem>
            </Menu>
        </>
    ) : null;

    const renderedFilters = typeof filters === 'function'
        ? filters({ exportButton: shouldPlaceExportInFilters ? exportButton : undefined })
        : filters;

    return (
        <Card
            sx={{
                width: '100%',
                boxShadow: 'none',
                border: 'none',
                bgcolor: 'background.paper',
                borderRadius: 2
            }}
        >
            <CardContent sx={{ p: compact ? 0 : { xs: 1, md: 2.5 } }}>
                {/* Header & Search */}
                {renderedFilters ? (
                    <Box sx={{ mb: 2 }}>
                        <Box
                            sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                gap: 2,
                                flexWrap: { xs: 'wrap', sm: 'nowrap' },
                                alignItems: 'center',
                                mb: title ? 2 : 0,
                            }}
                        >
                            {title ? (
                                <Typography
                                    variant="h6"
                                    fontWeight="bold"
                                    color="text.primary"
                                    sx={{
                                        flex: '1 1 auto',
                                        width: { xs: '100%', sm: 'auto' },
                                        minWidth: 0,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap'
                                    }}
                                >
                                    {title}
                                </Typography>
                            ) : (
                                <Box />
                            )}

                            {(headerActions || (shouldPlaceExportInHeader && exportButton)) && (
                                <Box
                                    sx={{
                                        display: { xs: 'grid', sm: 'flex' },
                                        gridTemplateColumns: { xs: '1fr', sm: 'unset' },
                                        justifyContent: 'flex-end',
                                        flex: '0 0 auto',
                                        flexShrink: 0,
                                        alignItems: 'center',
                                        gap: 1,
                                        width: { xs: '100%', sm: 'auto' },
                                        flexWrap: { xs: 'wrap', sm: 'nowrap' },
                                        '& .MuiFormControl-root': { width: { xs: '100%', sm: 'auto' } },
                                        '& .MuiButton-root': { justifySelf: { xs: 'end', sm: 'auto' } },
                                    }}
                                >
                                    {headerActions}
                                    {shouldPlaceExportInHeader && exportButton}
                                </Box>
                            )}
                        </Box>

                        {renderedFilters}
                    </Box>
                ) : (
                    <Box
                        sx={{
                            mb: 2,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 2,
                            flexWrap: { xs: 'wrap', sm: 'nowrap' },
                        }}
                    >
                        {title ? (
                            <Typography
                                variant="h6"
                                fontWeight="bold"
                                color="text.primary"
                                sx={{ width: { xs: '100%', sm: 'auto' }, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                            >
                                {title}
                            </Typography>
                        ) : <Box />}

                        <Box
                            sx={{
                                display: { xs: 'grid', sm: 'flex' },
                                gridTemplateColumns: { xs: '1fr', sm: 'unset' },
                                alignItems: 'center',
                                justifyContent: 'flex-end',
                                gap: 1,
                                width: { xs: '100%', sm: 'auto' },
                                flexWrap: { xs: 'wrap', sm: 'nowrap' },
                                '& .MuiFormControl-root': { width: { xs: '100%', sm: 'auto' } },
                                '& .MuiButton-root': { justifySelf: { xs: 'end', sm: 'auto' } },
                            }}
                        >
                            {headerActions}
                            {!hideSearch && (
                                <TextField
                                    size="small"
                                    placeholder="ค้นหา..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    InputProps={{
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <SearchIcon color="action" />
                                            </InputAdornment>
                                        ),
                                    }}
                                    sx={{ minWidth: 250 }}
                                />
                            )}

                            {shouldPlaceExportInHeader && exportButton}
                        </Box>
                    </Box>
                )}

                {!compact && <Divider sx={{ mb: 2 }} />}

                {/* Table Container with Padding */}
                <Paper
                    elevation={0}
                    sx={{
                        width: '100%',
                        overflow: 'hidden',
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 2,
                    }}
                >
                    {loading && <LinearProgress sx={{ height: 2 }} />}

                    <TableContainer
                        sx={{
                            maxHeight: 600,
                            overflowX: 'auto',
                            WebkitOverflowScrolling: 'touch',
                        }}
                    >
                        <Table
                            stickyHeader
                            sx={{
                                // มือถือ: ป้องกันการบีบหัวตารางจนข้อความไทยแตกบรรทัด
                                minWidth: { xs: 720, sm: 'unset' },
                            }}
                        >
                            <TableHead>
                                <TableRow>
                                    {columns.map((column) => (
                                        <TableCell
                                            key={column.id}
                                            align={column.align}
                                            style={{ minWidth: column.minWidth }}
                                            sx={{
                                                fontWeight: 'bold',
                                                bgcolor: (theme) => theme.palette.mode === 'light' ? 'grey.100' : 'grey.800',
                                                whiteSpace: 'nowrap',
                                                wordBreak: 'keep-all',
                                                lineHeight: 1.2,
                                            }}
                                        >
                                            {column.label}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {visibleRows.map((row) => (
                                    <TableRow
                                        hover
                                        role="checkbox"
                                        tabIndex={-1}
                                        key={row.id}
                                        onClick={() => onRowClick?.(row)}
                                        sx={{
                                            '&:hover': {
                                                bgcolor: 'action.hover'
                                            },
                                            cursor: onRowClick ? 'pointer' : 'default'
                                        }}
                                    >
                                        {columns.map((column) => {
                                            const value = row[column.id as keyof T];
                                            return (
                                                <TableCell key={column.id} align={column.align}>
                                                    {column.render ? column.render(row) : value as React.ReactNode}
                                                </TableCell>
                                            );
                                        })}
                                    </TableRow>
                                ))}
                                {!loading && visibleRows.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={columns.length} align="center" sx={{ py: 8 }}>
                                            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, opacity: 0.6 }}>
                                                <InboxIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
                                                <Typography color="text.secondary" variant="body1">
                                                    ไม่พบข้อมูล
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>

                    {!hidePagination && (
                        <TablePagination
                            rowsPerPageOptions={[10, 25, 50, 100]}
                            component="div"
                            count={total}
                            rowsPerPage={rowsPerPage}
                            page={page}
                            onPageChange={handleChangePage}
                            onRowsPerPageChange={handleChangeRowsPerPage}
                            labelRowsPerPage="แถวต่อหน้า:"
                            sx={{ borderTop: '1px solid', borderColor: 'divider' }}
                        />
                    )}
                </Paper>
            </CardContent>
        </Card>
    );
}
