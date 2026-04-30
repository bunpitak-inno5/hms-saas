import React, { FC, useState, useMemo, useEffect } from "react";
import {
    Button, Menu, MenuItem, Box, Typography, useTheme
} from "@mui/material";
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { CalendarMonth, ArrowDropDown } from '@mui/icons-material';
import { format, startOfMonth, endOfMonth, isAfter, differenceInYears } from 'date-fns';
import { th } from 'date-fns/locale';

export type PeriodType = 'custom' | string;

interface PredefinedOption {
    value: PeriodType;
    label: string;
}

interface PeriodSelectorProps {
    predefinedOptions?: PredefinedOption[];
    selectedPeriodType: PeriodType;
    onPeriodTypeChange: (type: PeriodType) => void;
    onApplyCustomRange: (from: string | undefined, to: string | undefined) => void;
}

const MAX_CUSTOM_PERIOD_YEARS = 1;

const PeriodSelector: FC<PeriodSelectorProps> = (props) => {
    const { predefinedOptions = [], selectedPeriodType, onPeriodTypeChange, onApplyCustomRange } = props;
    const theme = useTheme();

    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const openPeriodMenu = Boolean(anchorEl);
    const [menuMinWidth, setMenuMinWidth] = useState<number | undefined>(undefined);

    const [menuSelectedPeriodType, setMenuSelectedPeriodType] = useState<PeriodType>(selectedPeriodType);
    const [tempDateFrom, setTempDateFrom] = useState<Date | null>(null);
    const [tempDateTo, setTempDateTo] = useState<Date | null>(null);
    const [customRangeError, setCustomRangeError] = useState<string | null>(null);

    useEffect(() => {
        if (openPeriodMenu) {
            setMenuSelectedPeriodType(selectedPeriodType);
            if (selectedPeriodType === 'custom' && (!tempDateFrom || !tempDateTo)) {
                const now = new Date();
                setTempDateFrom(startOfMonth(now));
                setTempDateTo(endOfMonth(now));
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [openPeriodMenu, selectedPeriodType]);


    const buttonLabel = useMemo(() => {
        if (selectedPeriodType === 'custom') {
            const from = tempDateFrom ? format(tempDateFrom, 'MMM d, yyyy', { locale: th }) : '';
            const to = tempDateTo ? format(tempDateTo, 'MMM d, yyyy', { locale: th }) : '';
            return from && to ? `${from} - ${to}` : 'กำหนดเอง';
        }
        const selectedOption = predefinedOptions.find(opt => opt.value === selectedPeriodType);
        return selectedOption ? selectedOption.label : '';
    }, [selectedPeriodType, predefinedOptions, tempDateFrom, tempDateTo]);

    useEffect(() => {
        if (menuSelectedPeriodType === 'custom' && (!tempDateFrom || !tempDateTo)) {
            const now = new Date();
            setTempDateFrom(startOfMonth(now));
            setTempDateTo(endOfMonth(now));
        }
    }, [menuSelectedPeriodType, tempDateFrom, tempDateTo]);


    const handleClickPeriodButton = (event: React.MouseEvent<HTMLButtonElement>) => {
        const el = event.currentTarget;
        setAnchorEl(el);
        setMenuMinWidth(el.getBoundingClientRect().width);
    };

    const handleClosePeriodMenu = () => {
        setAnchorEl(null);
        setTimeout(() => {
            setMenuSelectedPeriodType(selectedPeriodType);
            setCustomRangeError(null);
        }, 200);
    };

    const handleSelectPredefinedPeriod = (type: PeriodType) => {
        onPeriodTypeChange(type);
        setMenuSelectedPeriodType(type);
        handleClosePeriodMenu();
    };

    const handleApplyCustomRangeFromMenu = () => {
        setCustomRangeError(null);
        if (!tempDateFrom || !tempDateTo || isAfter(tempDateFrom, tempDateTo)) {
            setCustomRangeError('Invalid date range.');
            return;
        }
        const yearsDifference = differenceInYears(tempDateTo, tempDateFrom);
        if (yearsDifference > MAX_CUSTOM_PERIOD_YEARS) {
            setCustomRangeError(`Period cannot exceed ${MAX_CUSTOM_PERIOD_YEARS} year.`);
            return;
        }
        onApplyCustomRange(format(tempDateFrom, 'yyyy-MM-dd'), format(tempDateTo, 'yyyy-MM-dd'));
        onPeriodTypeChange('custom');
        handleClosePeriodMenu();
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
            <Button
                id="period-button"
                aria-controls={openPeriodMenu ? 'period-menu' : undefined}
                aria-haspopup="true"
                aria-expanded={openPeriodMenu ? 'true' : undefined}
                onClick={handleClickPeriodButton}
                variant="outlined"
                sx={{
                    borderRadius: '16px !important',
                    minWidth: '150px !important',
                    ml: 'auto',
                    flexShrink: 0,
                    justifyContent: 'space-between',
                    textTransform: 'none',
                    height: `${theme.spacing(5)} !important`,
                    backgroundColor: `${theme.palette.background.paper} !important`,
                    color: `${theme.palette.text.primary} !important`,
                    border: 'none !important',
                    width: { xs: '100%', sm: 'auto' },
                }}
                startIcon={<CalendarMonth />}
                endIcon={<ArrowDropDown />}
            >
                {buttonLabel}
            </Button>
            <Menu
                id="period-menu"
                anchorEl={anchorEl}
                open={openPeriodMenu}
                onClose={handleClosePeriodMenu}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                sx={{ mt: 1, borderRadius: '12px', boxShadow: theme.shadows[4] }}
                PaperProps={{
                    sx: {
                        minWidth: menuMinWidth,
                    },
                }}
            >
                {predefinedOptions.map((option) => (
                    <MenuItem key={option.value} onClick={() => handleSelectPredefinedPeriod(option.value)} selected={menuSelectedPeriodType === option.value}>
                        {option.label}
                    </MenuItem>
                ))}

                <MenuItem
                    onClick={() => setMenuSelectedPeriodType('custom')}
                    selected={menuSelectedPeriodType === 'custom'}
                >
                    กำหนดเอง
                </MenuItem>

                {menuSelectedPeriodType === 'custom' && (
                    <Box sx={{
                        p: 2,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        minWidth: { xs: '100%', sm: 280 },
                        borderTop: `1px solid ${theme.palette.divider}`,
                        mt: 1,
                        pt: 2
                    }}>
                        <DatePicker
                            label="จากวันที่"
                            value={tempDateFrom}
                            onChange={(newValue) => setTempDateFrom(newValue)}
                            format="yyyy-MM-dd"
                            slotProps={{ textField: { size: "small", fullWidth: true } }}
                        />
                        <DatePicker
                            label="ถึงวันที่"
                            value={tempDateTo}
                            onChange={(newValue) => setTempDateTo(newValue)}
                            format="yyyy-MM-dd"
                            slotProps={{ textField: { size: "small", fullWidth: true } }}
                        />
                        {customRangeError && (
                            <Typography variant="body2" color="error.main" sx={{ mt: -1, mb: 1, textAlign: 'center' }}>
                                {customRangeError}
                            </Typography>
                        )}
                        <Button
                            variant="contained"
                            onClick={handleApplyCustomRangeFromMenu}
                            disabled={!tempDateFrom || !tempDateTo || isAfter(tempDateFrom, tempDateTo)}
                            sx={{ borderRadius: '8px', width: { xs: '100%', sm: 'auto' } }}
                        >
                            Apply
                        </Button>
                    </Box>
                )}
            </Menu>
        </LocalizationProvider>
    );
};

export default PeriodSelector;