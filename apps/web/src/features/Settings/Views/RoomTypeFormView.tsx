import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Button,
    TextField,
    Grid2,
    Card,
    CardContent,
    Autocomplete,
    Chip,
} from '@mui/material';
import {
    Save as SaveIcon,
} from '@mui/icons-material';
import type { RoomTypeResponseDto, CreateRoomTypeDto, UpdateRoomTypeDto, AmenityMasterResponseDto } from '@hms/shared';
import { tokenStorage } from '@/utils/tokenStorage';
import DialogConfirm from '@/components/DialogConfirm';
import { pageSubtitleSx } from '@/constants/pageTypography';

interface RoomTypeFormViewProps {
    roomType?: RoomTypeResponseDto;
    amenities: AmenityMasterResponseDto[];
    onSave: (data: CreateRoomTypeDto | UpdateRoomTypeDto) => Promise<void>;
    onCancel: () => void;
}

const RoomTypeFormView: React.FC<RoomTypeFormViewProps> = ({
    roomType,
    amenities,
    onSave,
    onCancel
}) => {
    const [openSaveConfirm, setOpenSaveConfirm] = useState(false);
    const [basePriceInput, setBasePriceInput] = useState<string>('');
    const [pricePerHourInput, setPricePerHourInput] = useState<string>('');
    const [temporaryPriceInput, setTemporaryPriceInput] = useState<string>('');
    const [promotionBasePriceInput, setPromotionBasePriceInput] = useState<string>('');
    const [promotionPricePerHourInput, setPromotionPricePerHourInput] = useState<string>('');
    const [promotionTemporaryPriceInput, setPromotionTemporaryPriceInput] = useState<string>('');
    const [guestPerRoomInput, setGuestPerRoomInput] = useState<string>('1');
    const [pricePerExtraGuestInput, setPricePerExtraGuestInput] = useState<string>('');
    const [formData, setFormData] = useState<CreateRoomTypeDto & { amenities: string[]; }>({
        hotelId: tokenStorage.getUser()?.hotelId || '',
        code: '',
        name: '',
        description: '',
        basePrice: 0,
        pricePerHour: 0,
        temporaryPrice: 0,
        promotionBasePrice: undefined,
        promotionPricePerHour: undefined,
        promotionTemporaryPrice: undefined,
        amenities: [],
        guestPerRoom: 1,
        pricePerExtraGuest: undefined,
    });

    const availableAmenities = amenities.map(a => a.name);

    useEffect(() => {
        if (roomType) {
            const priceStr = roomType.basePrice.toString();
            const pricePerHourStr = roomType.pricePerHour?.toString() || '0';
            const temporaryPriceStr = roomType.temporaryPrice?.toString() || '0';
            const promotionBasePriceStr = roomType.promotionBasePrice?.toString() || '';
            const promotionPricePerHourStr = roomType.promotionPricePerHour?.toString() || '';
            const promotionTemporaryPriceStr = roomType.promotionTemporaryPrice?.toString() || '';
            const guestPerRoomStr = roomType.guestPerRoom?.toString() || '1';
            const pricePerExtraGuestStr = roomType.pricePerExtraGuest?.toString() || '';

            setBasePriceInput(priceStr);
            setPricePerHourInput(pricePerHourStr);
            setTemporaryPriceInput(temporaryPriceStr);
            setPromotionBasePriceInput(promotionBasePriceStr);
            setPromotionPricePerHourInput(promotionPricePerHourStr);
            setPromotionTemporaryPriceInput(promotionTemporaryPriceStr);
            setGuestPerRoomInput(guestPerRoomStr);
            setPricePerExtraGuestInput(pricePerExtraGuestStr);

            setFormData({
                hotelId: roomType.hotelId,
                code: roomType.code,
                name: roomType.name,
                description: roomType.description || '',
                basePrice: roomType.basePrice,
                pricePerHour: roomType.pricePerHour || 0,
                temporaryPrice: roomType.temporaryPrice || 0,
                promotionBasePrice: roomType.promotionBasePrice,
                promotionPricePerHour: roomType.promotionPricePerHour,
                promotionTemporaryPrice: roomType.promotionTemporaryPrice,
                amenities: roomType.amenities || [],
                guestPerRoom: roomType.guestPerRoom,
                pricePerExtraGuest: roomType.pricePerExtraGuest,
            });
        }
    }, [roomType]);

    const handleOpenSaveConfirm = () => {
        if (!formData.code || !formData.name || formData.basePrice <= 0) {
            return;
        }
        setOpenSaveConfirm(true);
    };

    const handleSave = async () => {
        if (roomType) {
            const updateData: UpdateRoomTypeDto = {
                code: formData.code,
                name: formData.name,
                description: formData.description,
                basePrice: formData.basePrice,
                pricePerHour: formData.pricePerHour,
                temporaryPrice: formData.temporaryPrice,
                promotionBasePrice: formData.promotionBasePrice,
                promotionPricePerHour: formData.promotionPricePerHour,
                promotionTemporaryPrice: formData.promotionTemporaryPrice,
                guestPerRoom: formData.guestPerRoom,
                pricePerExtraGuest: formData.pricePerExtraGuest,
                amenities: formData.amenities,
            };
            await onSave(updateData);
        } else {
            await onSave(formData);
        }
        setOpenSaveConfirm(false);
    };

    return (
        <Box
            sx={{
                width: '100%',
                maxWidth: 'none',
                p: { xs: 1, md: 2 },
                bgcolor: 'background.default',
                minHeight: '100vh',
            }}
        >
            <Box sx={{ mb: { xs: 3, md: 4 } }}>
                <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 'bold', mb: { xs: 0.75, md: 1 } }}>
                    {roomType ? 'แก้ไขประเภทห้องพัก' : 'เพิ่มประเภทห้องพักใหม่'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                    {roomType ? 'แก้ไขข้อมูลประเภทห้องพักและราคา' : 'กรอกข้อมูลประเภทห้องพักใหม่'}
                </Typography>
            </Box>

            <Card elevation={0} sx={{ border: 'none', borderRadius: 2, bgcolor: 'background.paper' }}>
                <CardContent sx={{ p: { xs: 1, md: 2.5 } }}>
                    <Grid2 container spacing={{ xs: 1.5, md: 2 }}>
                        <Grid2 size={{ xs: 12, md: 6 }}>
                        <TextField
                            label="รหัส"
                            value={formData.code}
                            onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                            fullWidth
                            required
                            placeholder="เช่น STD, DLX, STE"
                        />
                        </Grid2>
                        <Grid2 size={{ xs: 12, md: 6 }}>
                        <TextField
                            label="ชื่อประเภทห้องพัก"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            fullWidth
                            required
                            placeholder="เช่น ห้องมาตรฐาน"
                        />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                        <TextField
                            label="คำอธิบาย"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            fullWidth
                            multiline
                            rows={3}
                            placeholder="อธิบายลักษณะของประเภทห้องพัก"
                        />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: { xs: 1, md: 0.75 } }}>
                            ราคาปกติ
                        </Typography>
                        </Grid2>
                        <Grid2 size={{ xs: 12, md: 4 }}>
                        <TextField
                            label="ราคาต่อคืน (บาท/คืน)"
                            type="text"
                            value={basePriceInput}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                    setBasePriceInput(value);
                                    setFormData({ ...formData, basePrice: value === '' ? 0 : Number(value) });
                                }
                            }}
                            fullWidth
                            required
                            placeholder="0"
                        />
                        </Grid2>
                        <Grid2 size={{ xs: 12, md: 4 }}>
                        <TextField
                            label="ราคาชั่วคราว (บาท/3 ชม.)"
                            type="text"
                            value={temporaryPriceInput}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                    setTemporaryPriceInput(value);
                                    setFormData({ ...formData, temporaryPrice: value === '' ? 0 : Number(value) });
                                }
                            }}
                            fullWidth
                            placeholder="0"
                        />
                        </Grid2>
                        <Grid2 size={{ xs: 12, md: 4 }}>
                        <TextField
                            label="ราคาต่อชั่วโมง (บาท/ชม.)"
                            type="text"
                            value={pricePerHourInput}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                    setPricePerHourInput(value);
                                    setFormData({ ...formData, pricePerHour: value === '' ? 0 : Number(value) });
                                }
                            }}
                            fullWidth
                            placeholder="0"
                        />
                        </Grid2>
                        <Grid2 size={{ xs: 12 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: { xs: 1, md: 0.75 } }}>
                            ราคา Promotion
                        </Typography>
                        </Grid2>
                        <Grid2 size={{ xs: 12, md: 4 }}>
                        <TextField
                            label="ราคาต่อคืน (บาท/คืน)"
                            type="text"
                            value={promotionBasePriceInput}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                    setPromotionBasePriceInput(value);
                                    setFormData({ ...formData, promotionBasePrice: value === '' ? null : Number(value) });
                                }
                            }}
                            fullWidth
                            placeholder="ไม่ระบุ"
                            helperText="เว้นว่างถ้าไม่มี promotion"
                        />
                        </Grid2>
                        <Grid2 size={{ xs: 12, md: 4 }}>
                        <TextField
                            label="ราคาชั่วคราว (บาท/3 ชม.)"
                            type="text"
                            value={promotionTemporaryPriceInput}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                    setPromotionTemporaryPriceInput(value);
                                    setFormData({ ...formData, promotionTemporaryPrice: value === '' ? null : Number(value) });
                                }
                            }}
                            fullWidth
                            placeholder="ไม่ระบุ"
                            helperText="เว้นว่างถ้าไม่มี promotion"
                        />
                        </Grid2>
                        <Grid2 size={{ xs: 12, md: 4 }}>
                        <TextField
                            label="ราคาต่อชั่วโมง (บาท/ชม.)"
                            type="text"
                            value={promotionPricePerHourInput}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                    setPromotionPricePerHourInput(value);
                                    setFormData({ ...formData, promotionPricePerHour: value === '' ? null : Number(value) });
                                }
                            }}
                            fullWidth
                            placeholder="ไม่ระบุ"
                            helperText="เว้นว่างถ้าไม่มี promotion"
                        />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: { xs: 1, md: 0.75 }, mt: { xs: 2, md: 1 } }}>
                            จำนวนลูกค้า
                        </Typography>
                        </Grid2>
                        <Grid2 size={{ xs: 12, md: 4 }}>
                        <TextField
                            label="จำนวนลูกค้าต่อห้อง (คน)"
                            type="text"
                            value={guestPerRoomInput}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d+$/.test(value)) {
                                    setGuestPerRoomInput(value);
                                    setFormData({ ...formData, guestPerRoom: value === '' ? 1 : Number(value) });
                                }
                            }}
                            fullWidth
                            required
                            placeholder="1"
                            helperText="จำนวนลูกค้าสูงสุดที่รองรับต่อห้อง"
                        />
                        </Grid2>
                        <Grid2 size={{ xs: 12, md: 4 }}>
                        <TextField
                            label="ราคาต่อคนถ้าเกินกำหนด (บาท/คน)"
                            type="text"
                            value={pricePerExtraGuestInput}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                    setPricePerExtraGuestInput(value);
                                    setFormData({ ...formData, pricePerExtraGuest: value === '' ? null : Number(value) });
                                }
                            }}
                            fullWidth
                            placeholder="ไม่ระบุ"
                            helperText="ค่าใช้จ่ายเพิ่มเติมสำหรับลูกค้าที่เกินจำนวนกำหนด"
                        />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }} mt={{ xs: 2, md: 4 }}>
                        <Autocomplete
                            multiple
                            options={availableAmenities}
                            value={formData.amenities}
                            onChange={(_, newValue) => setFormData({ ...formData, amenities: newValue })}
                            getOptionLabel={(option) => option}
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    label="สิ่งอำนวยความสะดวก"
                                    placeholder="เลือกสิ่งอำนวยความสะดวก"
                                />
                            )}
                            renderTags={(value, getTagProps) =>
                                value.map((option, index) => {
                                    const { key, ...tagProps } = getTagProps({ index });
                                    return (
                                        <Chip
                                            key={key}
                                            variant="outlined"
                                            label={option}
                                            {...tagProps}
                                        />
                                    );
                                })
                            }
                        />
                        </Grid2>

                        <Grid2 size={{ xs: 12 }}>
                            <Box
                                sx={{
                                    mt: { xs: 2, md: 4 },
                                    display: 'flex',
                                    gap: 2,
                                    justifyContent: 'flex-end',
                                    flexDirection: { xs: 'column-reverse', sm: 'row' },
                                    alignItems: { xs: 'stretch', sm: 'center' },
                                }}
                            >
                                <Button
                                    variant="outlined"
                                    onClick={onCancel}
                                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                                >
                                    ยกเลิก
                                </Button>
                                <Button
                                    variant="contained"
                                    startIcon={<SaveIcon />}
                                    onClick={handleOpenSaveConfirm}
                                    disabled={!formData.code || !formData.name || formData.basePrice <= 0}
                                    sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'auto' } }}
                                >
                                    บันทึก
                                </Button>
                            </Box>
                        </Grid2>
                    </Grid2>
                </CardContent>
            </Card>

            <DialogConfirm
                open={openSaveConfirm}
                action={roomType ? "edit" : "create"}
                title={roomType ? "แก้ไขประเภทห้องพัก" : "เพิ่มประเภทห้องพัก"}
                message={roomType ? `คุณต้องการแก้ไขประเภทห้องพัก "${formData.name}" หรือไม่?` : `คุณต้องการเพิ่มประเภทห้องพัก "${formData.name}" หรือไม่?`}
                onClose={() => setOpenSaveConfirm(false)}
                onSubmit={handleSave}
            />
        </Box>
    );
};

export default RoomTypeFormView;
