import type { LprRecognizeResponseDto } from '@hms/shared';
import ApiService from '@/services/apisService';
import type { InternalAxiosRequestConfig } from 'axios';

export const lprService = {
    async recognizeFromImage(file: File): Promise<LprRecognizeResponseDto> {
        const formData = new FormData();
        formData.append('file', file);

        const response = await ApiService.post<LprRecognizeResponseDto>('/lpr/recognize', formData, {
            timeout: 120_000,
            transformRequest: [
                (data, headers) => {
                    if (data instanceof FormData) {
                        if (headers && typeof (headers as { delete?: (k: string) => void }).delete === 'function') {
                            (headers as { delete: (k: string) => void }).delete('Content-Type');
                        } else if (headers && typeof headers === 'object') {
                            delete (headers as Record<string, unknown>)['Content-Type'];
                        }
                    }
                    return data;
                },
            ],
        } as InternalAxiosRequestConfig);
        return response.data;
    },
};
