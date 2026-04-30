import { Controller, Get, Put, Body, Param, Res, StreamableFile, UseGuards, Req } from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from 'src/auth/guards';
import { CameraService } from './camera.service';
import { CameraConfigService } from './camera-config.service';
import { CameraType } from '../../../../packages/shared/src/enums/camera.enum';
import { UpsertCameraConfigDto } from '../../../../packages/shared/src/dto/camera/camera-config.dto';
import { HotelsService } from '../hotels/hotels.service';

@Controller('camera')
@UseGuards(JwtAuthGuard)
export class CameraController {
    constructor(
        private readonly cameraService: CameraService,
        private readonly cameraConfigService: CameraConfigService,
        private readonly hotelsService: HotelsService,
    ) { }

    // ── Camera config CRUD ───────────────────────────────────────────────

    /** GET /camera/configs — ดึง configs ทั้งหมดของ hotel */
    @Get('configs')
    async getConfigs(@Req() req: any) {
        const hotel = await this.getFirstHotel();
        return this.cameraConfigService.findAll(hotel.id);
    }

    /** GET /camera/configs/:type — ดึง config ตาม type */
    @Get('configs/:type')
    async getConfig(@Param('type') type: CameraType) {
        const hotel = await this.getFirstHotel();
        return this.cameraConfigService.findByType(hotel.id, type);
    }

    /** PUT /camera/configs/:type — upsert config + reload stream ถ้า type=checkin */
    @Put('configs/:type')
    async upsertConfig(@Param('type') type: CameraType, @Body() body: Omit<UpsertCameraConfigDto, 'cameraType'>) {
        const hotel = await this.getFirstHotel();
        const result = await this.cameraConfigService.upsert(hotel.id, { ...body, cameraType: type });
        if (type === CameraType.CHECKIN) {
            await this.cameraService.reloadStream();
        }
        return result;
    }

    // ── Stream helpers ───────────────────────────────────────────────────

    /** Reload stream หลังบันทึก camera settings ใหม่ */
    @Get('reload')
    async reload() {
        await this.cameraService.reloadStream();
        return { ok: true };
    }

    @Get('status')
    async getStatus() {
        return { enabled: await this.cameraService.checkConfigured() };
    }

    /** MJPEG stream — ต่อสายครั้งเดียว browser รับเฟรมมาเรื่อยๆ ใช้กับ <img src> */
    @Get('mjpeg')
    async mjpeg(@Res() res: Response): Promise<void> {
        await this.cameraService.streamMjpeg(res);
    }

    /** เฟรมเดี่ยวสำหรับ fallback / compat เดิม */
    @Get('stream-frame')
    async streamFrame(): Promise<StreamableFile> {
        const buffer = await this.cameraService.fetchStreamFrame();
        return new StreamableFile(buffer, {
            type: 'image/jpeg',
            disposition: 'inline; filename="frame.jpg"',
        });
    }

    /** ภาพคุณภาพสูงสำหรับส่ง LPR */
    @Get('snapshot')
    async snapshot(): Promise<StreamableFile> {
        const buffer = await this.cameraService.fetchSnapshot();
        return new StreamableFile(buffer, {
            type: 'image/jpeg',
            disposition: 'inline; filename="snapshot.jpg"',
        });
    }

    // ── Private helpers ──────────────────────────────────────────────────

    private async getFirstHotel() {
        const hotels = await this.hotelsService.findAll({ page: 1, limit: 1 });
        const hotel = Array.isArray(hotels) ? hotels[0] : (hotels as any)?.data?.[0];
        return hotel;
    }
}

