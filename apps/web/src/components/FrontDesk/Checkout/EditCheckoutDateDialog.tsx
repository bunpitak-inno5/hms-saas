import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Stack,
    Typography,
    Box,
} from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { th } from 'date-fns/locale';

interface EditCheckoutDateDialogProps {
    open: boolean;
    currentDate: Date;
    checkInDate: Date;
    onClose: () => void;
    onConfirm: (newDate: Date) => void;
}

export const EditCheckoutDateDialog: React.FC<EditCheckoutDateDialogProps> = ({
    open,
    currentDate,
    checkInDate,
    onClose,
    onConfirm,
}) => {
    const [checkoutDate, setCheckoutDate] = useState<Date | null>(currentDate);

    useEffect(() => {
        if (open) {
            setCheckoutDate(currentDate);
        }
    }, [open, currentDate]);

    const handleConfirm = () => {
        if (checkoutDate) {
            onConfirm(checkoutDate);
        }
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
            <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
                <DialogTitle>แก้ไขวัน-เวลาเช็คเอาท์</DialogTitle>
                <DialogContent>
                    <Stack spacing={3} sx={{ mt: 2 }}>
                        <Box>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                วันเช็คอินปัจจุบัน
                            </Typography>
                            <Typography variant="body1" fontWeight={500}>
                                {new Date(checkInDate).toLocaleString('th-TH', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                            </Typography>
                        </Box>

                        <DateTimePicker
                            label="วัน-เวลาเช็คเอาท์"
                            value={checkoutDate}
                            onChange={(newValue) => setCheckoutDate(newValue)}
                            minDateTime={new Date(checkInDate)}
                            ampm={false}
                            slotProps={{
                                textField: {
                                    fullWidth: true,
                                    helperText: 'เลือกวันและเวลาที่ต้องการเช็คเอาท์',
                                },
                            }}
                        />

                        <Box
                            sx={{
                                p: 2,
                                bgcolor: 'info.lighter',
                                borderRadius: 1,
                                border: '1px solid',
                                borderColor: 'info.light',
                            }}
                        >
                            <Typography variant="caption" color="info.dark">
                                💡 การเปลี่ยนวัน-เวลาเช็คเอาท์จะทำให้ระบบคำนวณค่าห้องพักใหม่อัตโนมัติ
                            </Typography>
                        </Box>
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose}>ยกเลิก</Button>
                    <Button
                        onClick={handleConfirm}
                        variant="contained"
                        disabled={!checkoutDate || checkoutDate <= checkInDate}
                    >
                        บันทึก
                    </Button>
                </DialogActions>
            </Dialog>
        </LocalizationProvider>
    );
};
