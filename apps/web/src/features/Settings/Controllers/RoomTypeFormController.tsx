import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate, useParams } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import type { CreateRoomTypeDto, RoomTypeResponseDto, RoomTypePageOptionsDto, UpdateRoomTypeDto } from '@hms/shared';
import RoomTypeFormView from '../Views/RoomTypeFormView';
import { roomTypesService } from '@/features/Settings/Services/roomTypesService';
import { amenitiesMasterService } from '@/features/Settings/Services/amenitiesMasterService';
import { amenitiesMasterStore, roomTypesStore } from '@/stores';
import { tokenStorage } from '@/utils/tokenStorage';
import LoadingBackdrop from '@/components/common/LoadingBackdrop';
import { useLoadingCounter } from '@/utils/useLoadingCounter';

function normalizeRoomTypeId(idParam: string | undefined): string | null {
  if (!idParam) return null;
  const trimmed = idParam.trim();
  return trimmed.length ? trimmed : null;
}

const RoomTypeFormController: React.FC = observer(() => {
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();
  const { id } = useParams();
  const roomTypeId = normalizeRoomTypeId(id);

  const { isLoading: isPageLoading, run: runPageLoad } = useLoadingCounter();
  const hotelId = tokenStorage.getUser()?.hotelId;

  const [roomType, setRoomType] = useState<RoomTypeResponseDto | undefined>(undefined);

  const mode = useMemo(() => (roomTypeId ? 'edit' : 'create'), [roomTypeId]);

  const loadAmenities = useCallback(async () => {
    if (!hotelId) return;
    const response = await amenitiesMasterService.getAll({ hotelId, isAll: true });
    amenitiesMasterStore.setAmenities(response.data);
  }, [hotelId]);

  const loadRoomType = useCallback(async () => {
    if (!roomTypeId) return;

    // Fast path: find in store list first
    const existing = roomTypesStore.roomTypes?.find((rt) => rt.id === roomTypeId);
    if (existing) {
      setRoomType(existing);
      return;
    }

    // Fallback: fetch first page with large take, then find by id.
    // (Service doesn't expose getById in this codebase.)
    const res = await roomTypesService.getAll({ page: 1, take: 200 } as unknown as Omit<RoomTypePageOptionsDto, 'skip'>);
    const found = res.data.find((rt) => rt.id === roomTypeId);
    if (found) {
      setRoomType(found);
      return;
    }

    enqueueSnackbar('ไม่พบประเภทห้องพักที่ต้องการแก้ไข', { variant: 'warning' });
    navigate('/settings/room-types');
  }, [enqueueSnackbar, navigate, roomTypeId]);

  const handleInitialLoad = useCallback(async () => {
    return runPageLoad(async () => {
      await loadAmenities();
      await loadRoomType();
    });
  }, [loadAmenities, loadRoomType, runPageLoad]);

  useEffect(() => {
    void handleInitialLoad();
  }, [handleInitialLoad]);

  const handleCancel = useCallback(() => {
    navigate('/settings/room-types');
  }, [navigate]);

  const handleSave = useCallback(async (data: CreateRoomTypeDto | UpdateRoomTypeDto) => {
    return runPageLoad(async () => {
      try {
        if (mode === 'edit' && roomTypeId) {
          const updated = await roomTypesService.update(roomTypeId, data as UpdateRoomTypeDto);
          roomTypesStore.updateRoomTypeInList(roomTypeId, updated);
          enqueueSnackbar('อัปเดตประเภทห้องพักสำเร็จ', { variant: 'success' });
        } else {
          const created = await roomTypesService.create(data as CreateRoomTypeDto);
          roomTypesStore.addRoomType(created);
          enqueueSnackbar('เพิ่มประเภทห้องพักสำเร็จ', { variant: 'success' });
        }

        navigate('/settings/room-types');
      } catch (error) {
        enqueueSnackbar(mode === 'edit' ? 'ไม่สามารถอัปเดตประเภทห้องพักได้' : 'ไม่สามารถเพิ่มประเภทห้องพักได้', { variant: 'error' });
        throw error;
      }
    });
  }, [enqueueSnackbar, mode, navigate, roomTypeId, runPageLoad]);

  return (
    <>
      <RoomTypeFormView
        roomType={roomType}
        amenities={amenitiesMasterStore.amenities}
        onSave={handleSave}
        onCancel={handleCancel}
      />
      <LoadingBackdrop
        open={isPageLoading}
        message={mode === 'edit' ? 'กำลังโหลดข้อมูลประเภทห้องพัก...' : 'กำลังเตรียมแบบฟอร์มประเภทห้องพัก...'}
      />
    </>
  );
});

export default RoomTypeFormController;

