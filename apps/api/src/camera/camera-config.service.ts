import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CameraConfig } from './camera-config.entity';
import { CameraType } from '../../../../packages/shared/src/enums/camera.enum';
import { UpsertCameraConfigDto } from '../../../../packages/shared/src/dto/camera/camera-config.dto';

@Injectable()
export class CameraConfigService {
    constructor(
        @InjectRepository(CameraConfig)
        private readonly repo: Repository<CameraConfig>,
    ) {}

    async findAll(hotelId: string): Promise<CameraConfig[]> {
        return this.repo.find({ where: { hotelId } });
    }

    async findByType(hotelId: string, cameraType: CameraType): Promise<CameraConfig | null> {
        return this.repo.findOne({ where: { hotelId, cameraType } });
    }

    /** Upsert — สร้างหรืออัปเดต config สำหรับ hotelId + cameraType */
    async upsert(hotelId: string, dto: UpsertCameraConfigDto): Promise<CameraConfig> {
        let config = await this.repo.findOne({
            where: { hotelId, cameraType: dto.cameraType },
        });

        if (!config) {
            config = this.repo.create({ hotelId, cameraType: dto.cameraType });
        }

        config.isActive = dto.isActive;
        config.cameraIp = dto.cameraIp ?? null;
        config.cameraUsername = dto.cameraUsername ?? null;
        config.cameraPassword = dto.cameraPassword ?? null;
        config.cameraStreamPath = dto.cameraStreamPath ?? null;
        config.cameraSnapshotPath = dto.cameraSnapshotPath ?? null;

        return this.repo.save(config);
    }
}
