import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Hotel } from '../hotels/hotel.entity';
import { CameraType } from '../../../../packages/shared/src/enums/camera.enum';

@Entity('camera_configs')
@Index(['hotel', 'cameraType'], { unique: true })
export class CameraConfig extends BaseEntity {
    @ManyToOne(() => Hotel, { onDelete: 'CASCADE', nullable: false })
    @JoinColumn({ name: 'hotel_id' })
    hotel: Hotel;

    @Column({ name: 'hotel_id' })
    hotelId: string;

    @Column({
        type: 'enum',
        enum: CameraType,
        comment: 'checkin | checkout — extendable for future camera roles',
    })
    cameraType: CameraType;

    @Column({ default: false })
    isActive: boolean;

    @Column({ nullable: true, comment: 'IP address of IP camera' })
    cameraIp: string | null;

    @Column({ nullable: true })
    cameraUsername: string | null;

    @Column({ nullable: true })
    cameraPassword: string | null;

    @Column({ nullable: true, comment: 'RTSP path for live stream' })
    cameraStreamPath: string | null;

    @Column({ nullable: true, comment: 'RTSP path for high-res snapshot' })
    cameraSnapshotPath: string | null;
}
