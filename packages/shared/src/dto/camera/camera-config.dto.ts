import { CameraType } from '../../enums/camera.enum';

export interface UpsertCameraConfigDto {
    cameraType: CameraType;
    isActive: boolean;
    cameraIp?: string;
    cameraUsername?: string;
    cameraPassword?: string;
    cameraStreamPath?: string;
    cameraSnapshotPath?: string;
}

export interface CameraConfigResponseDto {
    id: string;
    hotelId: string;
    cameraType: CameraType;
    isActive: boolean;
    cameraIp: string | null;
    cameraUsername: string | null;
    cameraPassword: string | null;
    cameraStreamPath: string | null;
    cameraSnapshotPath: string | null;
    createdAt: Date;
    updatedAt: Date;
}
