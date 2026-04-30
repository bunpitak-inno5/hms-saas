import { Injectable, Logger, ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { LprDetectionSummaryDto, LprRecognizeResponseDto } from '@hms/shared';

type LprInferDetection = {
    plateNumber?: string | null;
    province?: string | null;
    status?: string;
    ocrConf?: number;
};

type LprInferResponse = {
    detections?: LprInferDetection[];
};

/** Python/JSON often emits NaN/Infinity which `JSON.parse` rejects. */
function parseLprJson(text: string): unknown {
    const trimmed = text.replace(/^\uFEFF/, '').trim();
    if (!trimmed) {
        return {};
    }
    const sanitized = trimmed
        .replace(/\bNaN\b/g, 'null')
        .replace(/-Infinity\b/g, 'null')
        .replace(/\bInfinity\b/g, 'null'); // after -Infinity so positive infinity only
    return JSON.parse(sanitized);
}

@Injectable()
export class LprService {
    private readonly logger = new Logger(LprService.name);

    constructor(private readonly configService: ConfigService) { }

    private getBaseUrl(): string {
        const raw = this.configService.get<string>('LPR_SERVICE_URL')?.trim();
        if (!raw) {
            throw new ServiceUnavailableException(
                'LPR service is not configured (set LPR_SERVICE_URL, e.g. http://127.0.0.1:8001)',
            );
        }
        return raw.replace(/\/$/, '');
    }

    private getAuthHeaders(): Record<string, string> {
        const apiKey = this.configService.get<string>('LPR_API_KEY')?.trim();
        if (!apiKey) return {};
        return { Authorization: `Bearer ${apiKey}` };
    }

    async recognizeFromBuffer(buffer: Buffer, originalname: string, mimetype: string): Promise<LprRecognizeResponseDto> {
        const baseUrl = this.getBaseUrl();
        const url = `${baseUrl}/api/v1/recognitions`;

        const form = new FormData();
        const bytes = new Uint8Array(buffer);
        form.append(
            'file',
            new Blob([bytes], { type: mimetype || 'application/octet-stream' }),
            originalname || 'plate.jpg',
        );

        let res: Response;
        try {
            res = await fetch(url, {
                method: 'POST',
                headers: this.getAuthHeaders(),
                body: form,
                signal: AbortSignal.timeout(120_000),
            });
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            this.logger.warn(`LPR request failed: ${msg}`);
            throw new ServiceUnavailableException(
                'Cannot reach LPR service. Is it running? (e.g. uvicorn on port 8000)',
            );
        }

        const text = await res.text();
        let body: unknown;
        try {
            body = text ? parseLprJson(text) : {};
        } catch (e) {
            const hint = e instanceof Error ? e.message : String(e);
            this.logger.warn(
                `LPR non-JSON response (${res.status}): ${hint} — body start: ${text.slice(0, 400)}`,
            );
            throw new ServiceUnavailableException(
                'LPR service returned an invalid response (check API logs; ensure lpr_new is FastAPI on /api/v1/recognitions)',
            );
        }

        if (res.status === 422) {
            const raw = (body as { detail?: unknown; }).detail;
            let detail = 'Cannot decode image';
            if (typeof raw === 'string') {
                detail = raw;
            } else if (Array.isArray(raw) && raw.length > 0 && typeof (raw[0] as { msg?: string; }).msg === 'string') {
                detail = (raw[0] as { msg: string; }).msg;
            }
            throw new UnprocessableEntityException(detail);
        }

        if (!res.ok) {
            const detail = (body as { detail?: string; })?.detail || `LPR HTTP ${res.status}`;
            this.logger.warn(`LPR error ${res.status}: ${detail}`);
            throw new ServiceUnavailableException(typeof detail === 'string' ? detail : 'LPR service error');
        }

        const parsed = body as LprInferResponse;
        const rawList = Array.isArray(parsed.detections) ? parsed.detections : [];

        const detections: LprDetectionSummaryDto[] = rawList.map((d) => ({
            plateNumber: d.plateNumber ?? null,
            province: d.province ?? null,
            status: String(d.status ?? 'unknown'),
            ocrConf: typeof d.ocrConf === 'number' ? d.ocrConf : 0,
        }));

        const first = detections[0];
        const plateNumber = first?.plateNumber ?? null;
        const province = first?.province ?? null;

        let plateText: string | null = null;
        if (plateNumber) {
            plateText = province ? `${plateNumber} ${province}`.trim() : plateNumber;
        }

        return {
            plateText,
            plateNumber,
            province,
            detections,
        };
    }

}
