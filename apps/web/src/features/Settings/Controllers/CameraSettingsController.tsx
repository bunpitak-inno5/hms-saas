import React, { useCallback, useEffect, useState } from 'react';
import { useSnackbar } from 'notistack';
import { CameraType } from '@hms/shared';
import type { CameraConfigResponseDto, UpsertCameraConfigDto } from '@hms/shared';
import cameraConfigService from '../Services/cameraConfigService';
import CameraSettingsView from '../Views/CameraSettingsView';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

const CameraSettingsController: React.FC = () => {
    const { enqueueSnackbar } = useSnackbar();
    const { isLoading, run } = useLoadingCounter();
    const [checkinConfig, setCheckinConfig] = useState<CameraConfigResponseDto | null>(null);
    const [checkoutConfig, setCheckoutConfig] = useState<CameraConfigResponseDto | null>(null);

    const handleRefresh = useCallback(async () => {
        return run(async () => {
            try {
                const [ci, co] = await Promise.all([
                    cameraConfigService.getByType(CameraType.CHECKIN),
                    cameraConfigService.getByType(CameraType.CHECKOUT),
                ]);
                setCheckinConfig(ci);
                setCheckoutConfig(co);
            } catch {
                enqueueSnackbar('ไม่สามารถโหลดข้อมูลกล้องได้', { variant: 'error' });
            }
        });
    }, [enqueueSnackbar, run]);

    useEffect(() => { handleRefresh(); }, [handleRefresh]);

    const handleSave = useCallback(async (type: CameraType, data: Omit<UpsertCameraConfigDto, 'cameraType'>) => {
        return run(async () => {
            try {
                const updated = await cameraConfigService.upsert(type, data);
                if (type === CameraType.CHECKIN) setCheckinConfig(updated);
                else setCheckoutConfig(updated);
                enqueueSnackbar('บันทึกการตั้งค่ากล้องเรียบร้อยแล้ว', { variant: 'success' });
            } catch {
                enqueueSnackbar('ไม่สามารถบันทึกข้อมูลได้', { variant: 'error' });
            }
        });
    }, [enqueueSnackbar, run]);

    return (
        <>
            <LoadingBackdrop open={isLoading} />
            <CameraSettingsView
                checkinConfig={checkinConfig}
                checkoutConfig={checkoutConfig}
                onSave={handleSave}
            />
        </>
    );
};

export default CameraSettingsController;
