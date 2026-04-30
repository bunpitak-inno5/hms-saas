import React, { useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Grid2
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { CreateVendorDto, Vendor } from '@/features/Settings/Services/vendorService';

interface VendorDialogProps {
    open: boolean;
    onClose: () => void;
    onSubmit: (data: CreateVendorDto) => Promise<void>;
    vendor?: Vendor | null;
    loading?: boolean;
}

const VendorDialog: React.FC<VendorDialogProps> = ({
    open,
    onClose,
    onSubmit,
    vendor,
    loading
}) => {
    const { control, handleSubmit, reset, setValue } = useForm<CreateVendorDto>({
        defaultValues: {
            name: '',
            contactName: '',
            phone: '',
            email: '',
            address: '',
            taxId: '',
            notes: ''
        }
    });

    useEffect(() => {
        if (vendor) {
            setValue('name', vendor.name);
            setValue('contactName', vendor.contactName || '');
            setValue('phone', vendor.phone || '');
            setValue('email', vendor.email || '');
            setValue('address', vendor.address || '');
            setValue('taxId', vendor.taxId || '');
            setValue('notes', vendor.notes || '');
        } else {
            reset({
                name: '',
                contactName: '',
                phone: '',
                email: '',
                address: '',
                taxId: '',
                notes: ''
            });
        }
    }, [vendor, setValue, reset, open]);

    const handleFormSubmit = async (data: CreateVendorDto) => {
        await onSubmit(data);
        onClose();
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>
                {vendor ? 'แก้ไขข้อมูลคู่ค้า' : 'เพิ่มคู่ค้าใหม่'}
            </DialogTitle>
            <form onSubmit={handleSubmit(handleFormSubmit)}>
                <DialogContent>
                    <Grid2 container spacing={2}>
                        <Grid2 size={{ xs: 12 }}>
                            <Controller
                                name="name"
                                control={control}
                                rules={{ required: 'กรุณาระบุชื่อร้านค้า/บริษัท' }}
                                render={({ field, fieldState: { error } }) => (
                                    <TextField
                                        {...field}
                                        label="ชื่อร้านค้า/บริษัท"
                                        fullWidth
                                        error={!!error}
                                        helperText={error?.message}
                                    />
                                )}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="contactName"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        label="ชื่อผู้ติดต่อ"
                                        fullWidth
                                    />
                                )}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="phone"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        label="เบอร์โทรศัพท์"
                                        fullWidth
                                    />
                                )}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="email"
                                control={control}
                                rules={{
                                    pattern: {
                                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                        message: 'รูปแบบอีเมลไม่ถูกต้อง'
                                    }
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <TextField
                                        {...field}
                                        label="อีเมล"
                                        type="email"
                                        fullWidth
                                        error={!!error}
                                        helperText={error?.message}
                                    />
                                )}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="taxId"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        label="เลขประจำตัวผู้เสียภาษี"
                                        fullWidth
                                    />
                                )}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <Controller
                                name="address"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        label="ที่อยู่"
                                        fullWidth
                                        multiline
                                        rows={2}
                                    />
                                )}
                            />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                            <Controller
                                name="notes"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        label="หมายเหตุ"
                                        fullWidth
                                        multiline
                                        rows={2}
                                    />
                                )}
                            />
                        </Grid2>
                    </Grid2>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose}>ยกเลิก</Button>
                    <Button type="submit" variant="contained" disabled={loading}>
                        บันทึก
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};

export default VendorDialog;
