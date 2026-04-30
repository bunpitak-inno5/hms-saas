import { Injectable, Logger, OnModuleDestroy, ServiceUnavailableException } from '@nestjs/common';
import { spawn, ChildProcess } from 'child_process';
import { CameraConfigService } from './camera-config.service';
import { HotelsService } from '../hotels/hotels.service';
import { CameraType } from '../../../../packages/shared/src/enums/camera.enum';

@Injectable()
export class CameraService implements OnModuleDestroy {
    private readonly logger = new Logger(CameraService.name);

    constructor(
        private readonly cameraConfigService: CameraConfigService,
        private readonly hotelsService: HotelsService,
    ) { }

    // ── Persistent stream process ──────────────────────────────────────────
    private streamProc: ChildProcess | null = null;
    private streamProcUrl: string | null = null;
    private latestFrame: Buffer | null = null;
    private frameBuffer: Buffer = Buffer.alloc(0);
    private restartTimer: NodeJS.Timeout | null = null;

    isConfigured(): boolean {
        return false; // ใช้ checkConfigured() แทน
    }

    async checkConfigured(): Promise<boolean> {
        const { streamUrl } = await this.getCameraUrls();
        return !!streamUrl;
    }

    /** อ่าน checkin camera config จาก camera_configs table */
    private async getCameraUrls(): Promise<{ streamUrl: string | null; snapshotUrl: string | null; }> {
        try {
            const hotels = await this.hotelsService.findAll({ page: 1, limit: 1 });
            const hotel = Array.isArray(hotels) ? hotels[0] : (hotels as any)?.data?.[0];
            if (!hotel) return { streamUrl: null, snapshotUrl: null };

            const config = await this.cameraConfigService.findByType(hotel.id, CameraType.CHECKIN);
            if (config?.isActive && config.cameraIp && config.cameraStreamPath) {
                const auth = config.cameraUsername
                    ? `${encodeURIComponent(config.cameraUsername)}:${encodeURIComponent(config.cameraPassword ?? '')}@`
                    : '';
                const base = `rtsp://${auth}${config.cameraIp}`;
                return {
                    streamUrl: `${base}${config.cameraStreamPath}`,
                    snapshotUrl: config.cameraSnapshotPath
                        ? `${base}${config.cameraSnapshotPath}`
                        : `${base}${config.cameraStreamPath}`,
                };
            }
        } catch {
            this.logger.warn('getCameraUrls: DB lookup failed');
        }
        return { streamUrl: null, snapshotUrl: null };
    }

    private async requireStreamUrl(): Promise<string> {
        const { streamUrl } = await this.getCameraUrls();
        if (!streamUrl) throw new ServiceUnavailableException('กล้องยังไม่ได้ตั้งค่า — ตั้งค่าในหน้าตั้งค่ากล้องก่อน');
        return streamUrl;
    }

    private async requireSnapshotUrl(): Promise<string> {
        const { snapshotUrl, streamUrl } = await this.getCameraUrls();
        const url = snapshotUrl || streamUrl;
        if (!url) throw new ServiceUnavailableException('กล้องยังไม่ได้ตั้งค่า — ตั้งค่าในหน้าตั้งค่ากล้องก่อน');
        return url;
    }

    /** Reload ffmpeg stream ด้วย URL ใหม่จาก DB — เรียกหลังบันทึก settings */
    async reloadStream(): Promise<void> {
        const { streamUrl } = await this.getCameraUrls();
        if (!streamUrl) {
            this.stopStreamProcess();
            return;
        }
        this.startStreamProcess(streamUrl);
    }

    // ── เริ่ม ffmpeg process ค้างไว้ — stream เฟรมเข้า latestFrame ตลอด ──
    private startStreamProcess(url: string): void {
        if (this.streamProc && this.streamProcUrl === url) return;

        this.stopStreamProcess();
        this.streamProcUrl = url;
        this.frameBuffer = Buffer.alloc(0);

        const ff = spawn(
            'ffmpeg',
            [
                '-rtsp_transport', 'tcp',
                '-fflags', 'nobuffer',
                '-flags', 'low_delay',
                '-i', url,
                '-f', 'mjpeg',
                '-q:v', '4',
                '-r', '10',   // 10fps สำหรับ live preview
                'pipe:1',
            ],
            { stdio: ['ignore', 'pipe', 'ignore'] },
        );
        this.streamProc = ff;

        ff.stdout!.on('data', (chunk: Buffer) => {
            // ถ้า process นี้ถูกแทนที่โดย process ใหม่แล้ว ไม่ต้องประมวลผล data เก่า
            if (this.streamProc !== ff) return;

            // concat chunk แล้วตัด JPEG frame (FF D8 … FF D9) ออกทีละเฟรม
            this.frameBuffer = Buffer.concat([this.frameBuffer, chunk]);

            for (; ;) {
                const start = this.frameBuffer.indexOf(Buffer.from([0xff, 0xd8]));
                if (start === -1) { this.frameBuffer = Buffer.alloc(0); break; }

                let end = -1;
                for (let i = start + 2; i < this.frameBuffer.length - 1; i++) {
                    if (this.frameBuffer[i] === 0xff && this.frameBuffer[i + 1] === 0xd9) {
                        end = i + 2;
                        break;
                    }
                }
                if (end === -1) {
                    // เฟรมยังไม่ครบ รอ chunk ถัดไป
                    if (start > 0) this.frameBuffer = this.frameBuffer.subarray(start);
                    break;
                }

                this.latestFrame = this.frameBuffer.subarray(start, end);
                this.frameBuffer = this.frameBuffer.subarray(end);
            }

            // ป้องกัน buffer บวม (เกิน 5MB ล้างทิ้ง)
            if (this.frameBuffer.length > 5 * 1024 * 1024) {
                this.frameBuffer = Buffer.alloc(0);
            }
        });

        ff.on('close', (code) => {
            // ถ้า process นี้ถูก kill โดย stopStreamProcess แล้ว this.streamProc จะไม่ใช่ ff อีกต่อไป
            // → ไม่ต้อง restart เพราะเป็นการปิดแบบตั้งใจ ไม่ใช่ crash
            if (this.streamProc !== ff) return;

            this.logger.warn(`Stream process closed (code ${code}) — restarting in 2s`);
            this.streamProc = null;
            if (this.streamProcUrl) {
                const restartUrl = this.streamProcUrl;
                this.restartTimer = setTimeout(() => this.startStreamProcess(restartUrl), 2000);
            }
        });

        ff.on('error', (err) => {
            const hint = err.message.includes('ENOENT')
                ? ' (ffmpeg ไม่ได้ติดตั้ง — รัน: brew install ffmpeg)' : '';
            this.logger.error(`Stream process error: ${err.message}${hint}`);
        });
    }

    private stopStreamProcess(): void {
        if (this.restartTimer) { clearTimeout(this.restartTimer); this.restartTimer = null; }
        if (this.streamProc) {
            const proc = this.streamProc;
            this.streamProc = null;
            proc.kill('SIGKILL');
        }
        this.streamProcUrl = null;
        this.latestFrame = null;
        this.frameBuffer = Buffer.alloc(0);
    }

    onModuleDestroy() {
        this.stopStreamProcess();
    }

    // ── API: ดึง frame ล่าสุดจาก buffer (เร็วมาก ไม่ต้อง spawn ใหม่) ──────
    async fetchStreamFrame(): Promise<Buffer> {
        const url = await this.requireStreamUrl();

        if (!this.streamProc || this.streamProcUrl !== url) {
            this.startStreamProcess(url);
        }

        // รอ frame แรกสูงสุด 8 วิ
        const deadline = Date.now() + 8_000;
        while (!this.latestFrame) {
            if (Date.now() > deadline) {
                throw new ServiceUnavailableException(
                    'กล้องไม่ส่งเฟรมภายใน 8 วินาที — ตรวจสอบ RTSP URL และการเชื่อมต่อ',
                );
            }
            await new Promise((r) => setTimeout(r, 50));
        }
        return this.latestFrame;
    }

    // ── API: MJPEG multipart stream — ต่อสายครั้งเดียว ส่งเฟรมมาเรื่อยๆ ─────
    async streamMjpeg(res: import('express').Response): Promise<void> {
        const url = await this.requireStreamUrl();

        if (!this.streamProc || this.streamProcUrl !== url) {
            this.startStreamProcess(url);
        }

        // รอ frame แรกสูงสุด 8 วิ
        const deadline = Date.now() + 8_000;
        while (!this.latestFrame) {
            if (Date.now() > deadline) {
                res.status(503).json({ message: 'กล้องไม่ส่งเฟรมภายใน 8 วินาที — ตรวจสอบ RTSP URL' });
                return;
            }
            await new Promise((r) => setTimeout(r, 50));
        }

        res.setHeader('Content-Type', 'multipart/x-mixed-replace; boundary=mjpeg-frame');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('Pragma', 'no-cache');
        res.flushHeaders();

        let closed = false;
        let lastFrameRef: Buffer | null = null;

        const pushFrame = () => {
            if (closed || !this.latestFrame) return;
            if (this.latestFrame === lastFrameRef) return; // ไม่ส่งเฟรมซ้ำ
            lastFrameRef = this.latestFrame;
            try {
                res.write(
                    `--mjpeg-frame\r\nContent-Type: image/jpeg\r\nContent-Length: ${lastFrameRef.length}\r\n\r\n`,
                );
                res.write(lastFrameRef);
                res.write('\r\n');
            } catch {
                closed = true;
            }
        };

        const timer = setInterval(pushFrame, 100); // ~10fps

        res.on('close', () => { closed = true; clearInterval(timer); });
        res.on('error', () => { closed = true; clearInterval(timer); });
    }

    // ── API: snapshot คุณภาพสูงสำหรับส่ง LPR (spawn ใหม่ 1 shots) ────────
    async fetchSnapshot(): Promise<Buffer> {
        const url = await this.requireSnapshotUrl();
        return this.captureOneShot(url, 25_000);
    }

    private captureOneShot(rtspUrl: string, timeoutMs: number): Promise<Buffer> {
        return new Promise((resolve, reject) => {
            const ff = spawn(
                'ffmpeg',
                [
                    '-rtsp_transport', 'tcp',
                    '-i', rtspUrl,
                    '-frames:v', '1',
                    '-f', 'image2',
                    '-vcodec', 'mjpeg',
                    '-q:v', '1',   // คุณภาพสูงสุดสำหรับ LPR
                    'pipe:1',
                ],
                { stdio: ['ignore', 'pipe', 'pipe'] },
            );

            const chunks: Buffer[] = [];
            ff.stdout.on('data', (c: Buffer) => chunks.push(c));

            const timer = setTimeout(() => {
                ff.kill('SIGKILL');
                reject(new ServiceUnavailableException(
                    `กล้องไม่ตอบสนองภายใน ${timeoutMs / 1000} วินาที`,
                ));
            }, timeoutMs);

            ff.on('close', (code) => {
                clearTimeout(timer);
                const buf = Buffer.concat(chunks);
                if (buf.length === 0) {
                    reject(new ServiceUnavailableException(
                        `ffmpeg ออกด้วย code ${code} โดยไม่มีภาพ — ตรวจสอบ RTSP URL`,
                    ));
                    return;
                }
                resolve(buf);
            });

            ff.on('error', (err) => {
                clearTimeout(timer);
                const hint = err.message.includes('ENOENT')
                    ? ' (ffmpeg ไม่ได้ติดตั้ง)' : '';
                reject(new ServiceUnavailableException(`ffmpeg error: ${err.message}${hint}`));
            });
        });
    }
}


