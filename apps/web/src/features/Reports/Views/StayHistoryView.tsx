import React, { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { BillingResponseDto, PageDto, StayHistoryPageOptionsDto, UpdateBillingInfoDto, BillingType, PaymentMethod } from '@hms/shared';
import { pageSubtitleSx } from '@/constants/pageTypography';
import StayHistoryTable from '@/components/Reports/StayHistoryTable';
import { ReceiptDialog } from '@/components/FrontDesk/Checkout/ReceiptDialog';
import { CheckoutSession, CheckoutSessionStatus, CheckoutChargeType } from '@/stores/checkoutStore';

import { RoomWithDetails } from '@/stores/roomsStore';

interface StayHistoryViewProps {
    refreshTrigger: number;
    onFetchData: (params: StayHistoryPageOptionsDto) => Promise<PageDto<BillingResponseDto>>;
    onUpdateBilling?: (id: string, data: UpdateBillingInfoDto) => Promise<void>;
    onCancelBilling?: (billing: BillingResponseDto) => void;
    onRestoreBilling?: (billing: BillingResponseDto) => void;
}

const StayHistoryView: React.FC<StayHistoryViewProps> = ({
    refreshTrigger,
    onFetchData,
    onUpdateBilling,
    onCancelBilling,
    onRestoreBilling,
}) => {
    const [receiptDialogOpen, setReceiptDialogOpen] = useState(false);
    const [selectedSession, setSelectedSession] = useState<CheckoutSession | null>(null);

    const handlePrintBill = (billing: BillingResponseDto) => {
        // Map BillingResponseDto to CheckoutSession for ReceiptDialog
        const session: CheckoutSession = {
            id: billing.id,
            room: {
                id: billing.roomId,
                number: billing.roomNumber,
                // Mock other required fields
                status: 'occupied',
                cleaningStatus: 'dirty',
                hotelId: billing.hotelId,
                roomTypeId: '',
                floor: 0,
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date(),
            } as unknown as RoomWithDetails,
            createdAt: new Date(billing.createdAt),
            status: CheckoutSessionStatus.COMPLETED,
            guestName: billing.guestName,
            guestPhone: billing.guestPhone,
            guestCitizenId: billing.guestCitizenId,
            companyName: billing.companyName,
            taxId: billing.taxId,
            address: billing.address,
            subDistrict: billing.subDistrict,
            district: billing.district,
            province: billing.province,
            zipCode: billing.zipCode,
            checkInDate: new Date(billing.checkInDate),
            checkOutDate: new Date(billing.checkOutDate),
            billingType: billing.billingType as BillingType,
            depositAmount: Number(billing.depositAmount || 0),
            discount: Number(billing.discount || 0),
            charges: billing.details.map(d => {
                // Map DTO types to CheckoutSession types
                let type: CheckoutChargeType = 'other';
                if (d.type === 'room') type = 'room';
                else if (d.type === 'damage') type = 'damage';
                else if (d.type === 'minibar') type = 'minibar';

                return {
                    id: d.id,
                    type,
                    description: d.description,
                    quantity: d.quantity,
                    unitPrice: d.unitPrice,
                    total: d.amount,
                };
            }),
            totalAmount: Number(billing.totalAmount),
            paidAmount: Number(billing.paidAmount),
            paymentMethod: billing.paymentMethod as PaymentMethod,
            paymentNote: billing.paymentNote,
        };

        setSelectedSession(session);
        setReceiptDialogOpen(true);
    };

    return (
        <Box sx={{ p: { xs: 1, md: 2 } }}>
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    justifyContent: 'space-between',
                    gap: { xs: 1.5, sm: 2 },
                    mb: { xs: 3, md: 4 },
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="h4"
                        sx={{
                            fontWeight: 'bold',
                            color: 'text.primary',
                            mb: { xs: 0.5, md: 1 },
                            fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2rem' },
                        }}
                    >
                    ประวัติการเข้าพัก
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={pageSubtitleSx}>
                        ตรวจสอบประวัติการเข้าพักและพิมพ์ใบเสร็จย้อนหลัง
                    </Typography>
                </Box>
            </Box>

            <StayHistoryTable
                refreshTrigger={refreshTrigger}
                onFetchData={onFetchData}
                onPrintBill={handlePrintBill}
                onCancelBilling={
                    onCancelBilling
                        ? async (billing) => { onCancelBilling(billing); }
                        : undefined
                }
                onRestoreBilling={
                    onRestoreBilling
                        ? async (billing) => { onRestoreBilling(billing); }
                        : undefined
                }
            />

            <ReceiptDialog
                open={receiptDialogOpen}
                onClose={() => setReceiptDialogOpen(false)}
                session={selectedSession}
                onSave={onUpdateBilling}
            />
        </Box>
    );
};

export default StayHistoryView;
