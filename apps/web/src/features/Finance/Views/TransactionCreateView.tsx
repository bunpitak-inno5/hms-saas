import React, { useEffect, useState } from 'react';
import {
    Box,
    Button,
    TextField,
    Grid2,
    MenuItem,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    IconButton,
    Card,
    CardContent,
    Divider,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    Paper,
    TableContainer
} from '@mui/material';
import {
    Add as AddIcon,
    Delete as DeleteIcon,
    Save as SaveIcon
} from '@mui/icons-material';
import { useForm, Controller, useFieldArray } from 'react-hook-form';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { th } from 'date-fns/locale';
import {
    TransactionType,
    TransactionCategory,
    CreateTransactionDto,
    ProductResponseDto
} from '@hms/shared';
import type { Vendor } from '@/features/Settings/Services/vendorService';

interface TransactionCreateViewProps {
    vendors: Vendor[];
    products: ProductResponseDto[];
    onSubmit: (data: CreateTransactionDto) => void;
    onCancel: () => void;
}

type TransactionFormData = CreateTransactionDto & {
    items: { productId: string; name: string; quantity: number; unitPrice: number; category: TransactionCategory; }[];
};

const TransactionCreateView: React.FC<TransactionCreateViewProps> = ({
    vendors,
    products,
    onSubmit,
    onCancel
}) => {
    const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
    const [pendingData, setPendingData] = useState<TransactionFormData | null>(null);

    const { control, handleSubmit, watch, setValue, } = useForm<TransactionFormData>({
        defaultValues: {
            type: TransactionType.INCOME,
            category: TransactionCategory.OTHER_INCOME,
            amount: 0,
            transactionDate: new Date().toISOString(),
            paymentMethod: 'CASH',
            notes: '',
            vendorId: '',
            items: [{ productId: '', name: '', quantity: 1, unitPrice: 0, category: TransactionCategory.OTHER_INCOME }]
        },
        mode: 'onSubmit'
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: 'items'
    });

    const type = watch('type');
    const category = watch('category'); // Main category (acts as default)
    const items = watch('items');

    // Calculate total for display immediately
    const totalAmount = items.reduce((sum, item) => sum + (Number(item.quantity || 0) * Number(item.unitPrice || 0)), 0);

    // Sync total to form amount for validation/submission
    useEffect(() => {
        setValue('amount', totalAmount);
    }, [items, setValue, totalAmount]);

    const handleTypeChange = (newType: TransactionType) => {
        setValue('type', newType);
        const newDefaultCategory = newType === TransactionType.INCOME
            ? TransactionCategory.OTHER_INCOME
            : TransactionCategory.OTHER_EXPENSE;

        setValue('category', newDefaultCategory);

        // Update existing items to match the new type's default category if they don't have a specific product
        const currentItems = items;
        currentItems.forEach((item, index) => {
            if (!item.productId) {
                setValue(`items.${index}.category`, newDefaultCategory);
            }
        });
    };

    const handleFormSubmit = (data: TransactionFormData) => {
        // Validate that at least one item has data
        const hasValidItems = data.items.some(item =>
            item.name && item.name.trim() !== '' && item.quantity > 0 && item.unitPrice >= 0
        );

        if (!hasValidItems) {
            // This shouldn't happen due to field-level validation, but just in case
            return;
        }

        setPendingData(data);
        setConfirmDialogOpen(true);
    };

    const handleConfirmSubmit = () => {
        if (pendingData) {
            // Prepare data for submission
            const submitData: CreateTransactionDto = {
                ...pendingData,
                amount: Number(totalAmount),
                transactionDate: pendingData.transactionDate ? new Date(pendingData.transactionDate).toISOString() : undefined,
                vendorId: pendingData.vendorId || undefined,
                items: pendingData.items.map(item => ({
                    productId: item.productId || undefined,
                    name: item.name,
                    quantity: Number(item.quantity),
                    unitPrice: Number(item.unitPrice),
                    category: item.category
                }))
            };
            onSubmit(submitData);
            setConfirmDialogOpen(false);
        }
    };

    const incomeCategories = [
        { value: TransactionCategory.PRODUCT_SALE, label: 'ขายสินค้า' },
        { value: TransactionCategory.SERVICE, label: 'บริการ' },
        { value: TransactionCategory.OTHER_INCOME, label: 'รายรับอื่นๆ' },
    ];

    const expenseCategories = [
        { value: TransactionCategory.STOCK_PURCHASE, label: 'จัดซื้อสินค้า' },
        { value: TransactionCategory.UTILITY, label: 'ค่าน้ำ/ค่าไฟ' },
        { value: TransactionCategory.MAINTENANCE, label: 'ค่าซ่อมบำรุง' },
        { value: TransactionCategory.SALARY, label: 'เงินเดือน' },
        { value: TransactionCategory.OTHER_EXPENSE, label: 'รายจ่ายอื่นๆ' },
    ];

    const currentCategories = type === TransactionType.INCOME ? incomeCategories : expenseCategories;

    const isStockTransaction = category === TransactionCategory.STOCK_PURCHASE || category === TransactionCategory.PRODUCT_SALE;

    return (
        <Box sx={{
            width: '100%',
            maxWidth: 'none',
            p: { xs: 1, md: 2 },
            bgcolor: 'background.default',
            minHeight: '100vh'
        }}>
            <Card elevation={0} sx={{ border: 'none', borderRadius: 2 }}>
                <CardContent sx={{ p: { xs: 1, md: 2.5 } }}>
                    <form onSubmit={handleSubmit(handleFormSubmit)}>
                        <Grid2 container spacing={{ xs: 1.5, md: 3 }}>
                            <Grid2 size={{ xs: 12 }} sx={{ display: 'flex', justifyContent: 'center', mb: { xs: 1.5, md: 2 } }}>
                                <Box sx={{
                                    display: 'inline-flex',
                                    gap: 0.5,
                                    p: 0.5,
                                    bgcolor: 'action.hover',
                                    borderRadius: 1.5,
                                    border: 1,
                                    borderColor: 'divider',
                                }}>
                                    <Box
                                        onClick={() => handleTypeChange(TransactionType.INCOME)}
                                        sx={{
                                            px: { xs: 2, sm: 3 },
                                            py: { xs: 0.75, sm: 1 },
                                            cursor: 'pointer',
                                            borderRadius: 1,
                                            bgcolor: type === TransactionType.INCOME ? 'primary.main' : 'transparent',
                                            color: type === TransactionType.INCOME ? 'white' : 'text.secondary',
                                            transition: 'all 0.15s',
                                            '&:hover': {
                                                color: type === TransactionType.INCOME ? 'white' : 'text.primary',
                                            }
                                        }}
                                    >
                                        <Typography variant="body2" fontWeight={600}>
                                            รายรับ
                                        </Typography>
                                    </Box>
                                    <Box
                                        onClick={() => handleTypeChange(TransactionType.EXPENSE)}
                                        sx={{
                                            px: { xs: 2, sm: 3 },
                                            py: { xs: 0.75, sm: 1 },
                                            cursor: 'pointer',
                                            borderRadius: 1,
                                            bgcolor: type === TransactionType.EXPENSE ? 'error.main' : 'transparent',
                                            color: type === TransactionType.EXPENSE ? 'white' : 'text.secondary',
                                            transition: 'all 0.15s',
                                            '&:hover': {
                                                color: type === TransactionType.EXPENSE ? 'white' : 'text.primary',
                                            }
                                        }}
                                    >
                                        <Typography variant="body2" fontWeight={600}>
                                            รายจ่าย
                                        </Typography>
                                    </Box>
                                </Box>
                            </Grid2>

                            <Grid2 size={{ xs: 12, md: 6 }}>
                                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={th}>
                                    <Controller
                                        name="transactionDate"
                                        control={control}
                                        render={({ field }) => (
                                            <DateTimePicker
                                                label="วันที่ทำรายการ"
                                                value={field.value ? new Date(field.value) : null}
                                                onChange={(newValue) => {
                                                    field.onChange(newValue ? newValue.toISOString() : '');
                                                }}
                                                slotProps={{ textField: { fullWidth: true } }}
                                                ampm={false}
                                                format="dd/MM/yyyy HH:mm"
                                            />
                                        )}
                                    />
                                </LocalizationProvider>
                            </Grid2>

                            <Grid2 size={{ xs: 12, md: 6 }}>
                                <Controller
                                    name="category"
                                    control={control}
                                    rules={{ required: 'กรุณาเลือกหมวดหมู่หลัก' }}
                                    render={({ field }) => (
                                        <TextField
                                            {...field}
                                            select
                                            label="หมวดหมู่หลัก"
                                            fullWidth
                                        >
                                            {currentCategories.map((option) => (
                                                <MenuItem key={option.value} value={option.value}>
                                                    {option.label}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                    )}
                                />
                            </Grid2>

                            <Grid2 size={{ xs: 12 }}>
                                <Divider sx={{ my: { xs: 1.5, md: 2 } }} />
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: { xs: 1.5, md: 2 } }}>
                                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>รายการ{`${type === TransactionType.INCOME ? 'รายรับ' : 'รายจ่าย'}`}</Typography>
                                    <Button
                                        startIcon={<AddIcon />}
                                        onClick={() => append({
                                            productId: '',
                                            name: '',
                                            quantity: 1,
                                            unitPrice: 0,
                                            category: category
                                        })}
                                        variant="contained"
                                        color="primary"
                                    >
                                        เพิ่มรายการ
                                    </Button>
                                </Box>

                                <TableContainer
                                    component={Paper}
                                    elevation={0}
                                    sx={{
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        borderRadius: 1,
                                        bgcolor: 'background.paper',
                                        overflowX: 'auto',
                                        WebkitOverflowScrolling: 'touch',
                                    }}
                                >
                                    <Table size="small" sx={{ minWidth: { xs: 720, md: 'unset' } }}>
                                        <TableHead>
                                            <TableRow sx={{
                                                bgcolor: 'action.hover',
                                                '& th': {
                                                    color: 'text.primary',
                                                    fontWeight: 'bold',
                                                    fontSize: '0.875rem',
                                                    py: 1.5,
                                                    whiteSpace: { xs: 'nowrap', md: 'normal' },
                                                    wordBreak: { xs: 'keep-all', md: 'normal' },
                                                    lineHeight: 1.2,
                                                }
                                            }}>
                                                {isStockTransaction && <TableCell width="25%">สินค้า (Stock)</TableCell>}
                                                <TableCell width="35%">รายการ</TableCell>
                                                <TableCell width="15%" align="right">จำนวน</TableCell>
                                                <TableCell width="15%" align="right">ราคา/หน่วย</TableCell>
                                                <TableCell width="10%" align="right">รวม</TableCell>
                                                <TableCell width="5%" align="center">ลบ</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {fields.map((field, index) => (
                                                <TableRow
                                                    key={field.id}
                                                    sx={{
                                                        '&:hover': {
                                                            bgcolor: 'action.hover'
                                                        },
                                                        '&:not(:last-child) td': {
                                                            borderBottom: '1px solid',
                                                            borderColor: 'divider'
                                                        }
                                                    }}
                                                >
                                                    {isStockTransaction && (
                                                        <TableCell sx={{ py: 1.5 }}>
                                                            <Controller
                                                                name={`items.${index}.productId`}
                                                                control={control}
                                                                render={({ field }) => (
                                                                    <TextField
                                                                        {...field}
                                                                        select
                                                                        fullWidth
                                                                        size="small"
                                                                        onChange={(e) => {
                                                                            field.onChange(e);
                                                                            const product = products.find(p => p.id === e.target.value);
                                                                            if (product) {
                                                                                setValue(`items.${index}.name`, product.name);
                                                                                setValue(`items.${index}.unitPrice`, product.price);
                                                                                setValue(`items.${index}.category`, category);
                                                                            }
                                                                        }}
                                                                    >
                                                                        <MenuItem value=""><em>ไม่ระบุ (Non-Stock)</em></MenuItem>
                                                                        {products.map((product) => (
                                                                            <MenuItem key={product.id} value={product.id}>
                                                                                {product.name} ({product.code})
                                                                            </MenuItem>
                                                                        ))}
                                                                    </TextField>
                                                                )}
                                                            />
                                                        </TableCell>
                                                    )}
                                                    <TableCell sx={{ py: 1.5 }}>
                                                        <Controller
                                                            name={`items.${index}.name`}
                                                            control={control}
                                                            rules={{ required: 'กรุณาระบุชื่อรายการ' }}
                                                            render={({ field, fieldState: { error } }) => (
                                                                <TextField
                                                                    {...field}
                                                                    fullWidth
                                                                    size="small"
                                                                    placeholder="ชื่อรายการ"
                                                                    disabled={isStockTransaction && !!items[index].productId}
                                                                    error={!!error}
                                                                    helperText={error?.message}
                                                                />
                                                            )}
                                                        />
                                                    </TableCell>
                                                    <TableCell sx={{ py: 1.5 }}>
                                                        <Controller
                                                            name={`items.${index}.quantity`}
                                                            control={control}
                                                            rules={{
                                                                required: 'กรุณาระบุจำนวน',
                                                                min: { value: 1, message: 'จำนวนต้องมากกว่า 0' }
                                                            }}
                                                            render={({ field, fieldState: { error } }) => (
                                                                <TextField
                                                                    {...field}
                                                                    type="number"
                                                                    fullWidth
                                                                    size="small"
                                                                    inputProps={{ min: 1, style: { textAlign: 'right' } }}
                                                                    error={!!error}
                                                                    helperText={error?.message}
                                                                />
                                                            )}
                                                        />
                                                    </TableCell>
                                                    <TableCell sx={{ py: 1.5 }}>
                                                        <Controller
                                                            name={`items.${index}.unitPrice`}
                                                            control={control}
                                                            rules={{
                                                                required: 'กรุณาระบุราคา',
                                                                min: { value: 0, message: 'ราคาต้องไม่ติดลบ' }
                                                            }}
                                                            render={({ field, fieldState: { error } }) => (
                                                                <TextField
                                                                    {...field}
                                                                    type="number"
                                                                    fullWidth
                                                                    size="small"
                                                                    inputProps={{ min: 0, style: { textAlign: 'right' } }}
                                                                    error={!!error}
                                                                    helperText={error?.message}
                                                                />
                                                            )}
                                                        />
                                                    </TableCell>
                                                    <TableCell align="right" sx={{ py: 1.5, fontWeight: 'medium' }}>
                                                        {(Number(items[index]?.quantity || 0) * Number(items[index]?.unitPrice || 0)).toLocaleString()}
                                                    </TableCell>
                                                    <TableCell align="center" sx={{ py: 1.5 }}>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => remove(index)}
                                                            color="error"
                                                            sx={{
                                                                '&:hover': {
                                                                    bgcolor: 'error.lighter'
                                                                }
                                                            }}
                                                        >
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>

                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3, p: 2, bgcolor: 'action.hover', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
                                    <Typography variant="h6" color="primary">
                                        ยอดรวมทั้งสิ้น: {Number(totalAmount).toLocaleString()} บาท
                                    </Typography>
                                </Box>
                                <Divider sx={{ my: 2 }} />
                            </Grid2>

                            {type === TransactionType.EXPENSE && (
                                <Grid2 size={{ xs: 12, md: 6 }}>
                                    <Controller
                                        name="vendorId"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                select
                                                label="จ่ายให้ (คู่ค้า/ร้านค้า)"
                                                fullWidth
                                                helperText="เลือกคู่ค้า (ถ้ามี)"
                                            >
                                                <MenuItem value="">ไม่ระบุ</MenuItem>
                                                {vendors.map((vendor) => (
                                                    <MenuItem key={vendor.id} value={vendor.id}>
                                                        {vendor.name}
                                                    </MenuItem>
                                                ))}
                                            </TextField>
                                        )}
                                    />
                                </Grid2>
                            )}

                            <Grid2 size={{ xs: 12, md: 6 }}>
                                <Controller
                                    name="paymentMethod"
                                    control={control}
                                    render={({ field }) => (
                                        <TextField
                                            {...field}
                                            select
                                            label="วิธีการชำระเงิน"
                                            fullWidth
                                        >
                                            <MenuItem value="CASH">เงินสด</MenuItem>
                                            <MenuItem value="TRANSFER">โอนเงิน</MenuItem>
                                            <MenuItem value="CREDIT_CARD">บัตรเครดิต</MenuItem>
                                        </TextField>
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
                                            label="รายละเอียดเพิ่มเติม"
                                            fullWidth
                                            multiline
                                            rows={3}
                                        />
                                    )}
                                />
                            </Grid2>

                            <Grid2
                                size={{ xs: 12 }}
                                sx={{
                                    display: 'flex',
                                    justifyContent: 'flex-end',
                                    gap: 2,
                                    mt: { xs: 1.5, md: 2 },
                                    flexDirection: { xs: 'column-reverse', sm: 'row' },
                                    alignItems: { xs: 'stretch', sm: 'center' },
                                }}
                            >
                                <Button
                                    onClick={onCancel}
                                    variant="outlined"
                                    color="inherit"
                                    sx={{ alignSelf: { xs: 'stretch', sm: 'auto' } }}
                                >
                                    ยกเลิก
                                </Button>
                                <Button
                                    type="submit"
                                    variant="contained"
                                    startIcon={<SaveIcon />}
                                    sx={{ alignSelf: { xs: 'stretch', sm: 'auto' } }}
                                >
                                    บันทึกรายการ
                                </Button>
                            </Grid2>
                        </Grid2>
                    </form>
                </CardContent>
            </Card>

            <Dialog
                open={confirmDialogOpen}
                onClose={() => setConfirmDialogOpen(false)}
            >
                <DialogTitle>ยืนยันการบันทึกรายการ</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        คุณต้องการบันทึกรายการ {type === TransactionType.INCOME ? 'รายรับ' : 'รายจ่าย'} จำนวนเงิน {Number(totalAmount).toLocaleString()} บาท ใช่หรือไม่?
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setConfirmDialogOpen(false)} color="inherit">ยกเลิก</Button>
                    <Button onClick={handleConfirmSubmit} variant="contained" color="primary" autoFocus>
                        ยืนยัน
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default TransactionCreateView;