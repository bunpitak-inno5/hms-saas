import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CameraController } from './camera.controller';
import { CameraService } from './camera.service';
import { CameraConfigService } from './camera-config.service';
import { CameraConfig } from './camera-config.entity';
import { HotelsModule } from '../hotels/hotels.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([CameraConfig]),
        HotelsModule,
    ],
    controllers: [CameraController],
    providers: [CameraService, CameraConfigService],
    exports: [CameraService, CameraConfigService],
})
export class CameraModule { }
