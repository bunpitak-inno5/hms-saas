import React, { useCallback, useEffect, useState } from 'react';
import { useSnackbar } from 'notistack';
import { tokenStorage } from '@/utils/tokenStorage';
import hotelService from '../Services/hotelService';
import HotelSettingsView from '../Views/HotelSettingsView';
import type { HotelResponseDto, UpdateHotelDto } from '@hms/shared';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const HotelSettingsController: React.FC = () => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
    const [hotel, setHotel] = useState<HotelResponseDto | null>(null);

    const handleRefresh = useCallback(async () => {
        return runPageLoad(async () => {
            try {
                const user = tokenStorage.getUser();
                if (!user?.hotelId) {
                    enqueueSnackbar('ไม่พบข้อมูล Hotel ID', { variant: 'error' });
                    throw new Error('Hotel ID not found');
                }

                const hotelData = await hotelService.getHotel(user.hotelId);
                setHotel(hotelData);
            } catch (error) {
                enqueueSnackbar('ไม่สามารถโหลดข้อมูลได้', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, runPageLoad]);

    useEffect(() => {
        handleRefresh();
    }, [handleRefresh]);

    const handleUpdate = useCallback(async (data: UpdateHotelDto) => {
        return runPageLoad(async () => {
            try {
                if (!hotel) {
                    enqueueSnackbar('ไม่พบข้อมูลโรงแรม', { variant: 'error' });
                    throw new Error('Hotel not found');
                }

                const updatedHotel = await hotelService.updateHotel(hotel.id, data);
                setHotel(updatedHotel);

                // Save updated hotel to localStorage
                tokenStorage.setHotel(updatedHotel);

                enqueueSnackbar('บันทึกการตั้งค่าเรียบร้อยแล้ว', { variant: 'success' });
                return updatedHotel;
            } catch (error) {
                enqueueSnackbar('ไม่สามารถบันทึกข้อมูลได้', { variant: 'error' });
                throw error;
            }
        });
    }, [enqueueSnackbar, hotel, runPageLoad]);

    return (
        <>
            <HotelSettingsView
                hotel={hotel}
                onUpdate={handleUpdate}
            />
            <LoadingBackdrop open={isPageLoading} message="กำลังโหลดข้อมูลตั้งค่าโรงแรม..." />
        </>
    );
};

export default HotelSettingsController;
