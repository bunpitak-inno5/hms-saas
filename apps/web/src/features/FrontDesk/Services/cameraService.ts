import ApiService from '@/services/apisService';
import { tokenStorage } from '@/utils/tokenStorage';
import type { AxiosError } from 'axios';

function getApiErrorMessage(err: unknown): string {
    const ax = err as AxiosError<ArrayBuffer | { message?: string | string[]; }>;
    const data = ax.response?.data;
    if (data && typeof data === 'object' && !(data instanceof ArrayBuffer)) {
        const m = (data as { message?: string | string[]; }).message;
        if (typeof m === 'string') return m;
        if (Array.isArray(m)) return m.join(', ');
    }
    if (data instanceof ArrayBuffer && data.byteLength > 0) {
        try {
            const text = new TextDecoder().decode(data);
            const j = JSON.parse(text) as { message?: string | string[]; };
            if (typeof j.message === 'string') return j.message;
            if (Array.isArray(j.message)) return j.message.join(', ');
        } catch { /* ignore */ }
    }
    return ax.message || 'ไม่ทราบสาเหตุ';
}

export const cameraService = {
    async getStatus(): Promise<{ enabled: boolean; }> {
        const response = await ApiService.get<{ enabled: boolean; }>('/camera/status');
        return response.data;
    },

    /** URL สำหรับ <img src> — MJPEG stream สายเดียวค้างไว้ ไม่ต้องมี JS loop */
    getMjpegStreamUrl(): string | null {
        const token = tokenStorage.getAccessToken();
        if (!token) return null;
        const baseUrl = import.meta.env.VITE_API_URL ?? '';
        return `${baseUrl}/camera/mjpeg?token=${encodeURIComponent(token)}`;
    },

    /** ภาพคุณภาพสูงสำหรับส่ง LPR (CAMERA_SNAPSHOT_URL) */
    async fetchSnapshotBlob(): Promise<Blob> {
        try {
            const response = await ApiService.get<ArrayBuffer>('/camera/snapshot', {
                responseType: 'arraybuffer',
                timeout: 30_000,
            });
            return new Blob([response.data], { type: 'image/jpeg' });
        } catch (err) {
            throw new Error(getApiErrorMessage(err));
        }
    },
};

