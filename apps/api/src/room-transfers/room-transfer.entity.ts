import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
} from 'typeorm';
import { Room } from '../rooms/room.entity';
import { User } from '../users/user.entity';

export enum TransferStatus {
    PENDING = 'pending',
    APPROVED = 'approved',
    COMPLETED = 'completed',
    REJECTED = 'rejected',
}

@Entity('room_transfers')
export class RoomTransfer {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'from_room_id', type: 'uuid' })
    fromRoomId: string;

    @ManyToOne(() => Room)
    @JoinColumn({ name: 'from_room_id' })
    fromRoom: Room;

    @Column({ name: 'to_room_id', type: 'uuid' })
    toRoomId: string;

    @ManyToOne(() => Room)
    @JoinColumn({ name: 'to_room_id' })
    toRoom: Room;

    @Column({ name: 'guest_name', nullable: true })
    guestName?: string;

    @Column({ name: 'guest_phone', nullable: true })
    guestPhone?: string;

    @Column({ type: 'text', nullable: true })
    reason?: string;

    @Column({ name: 'create_housekeeping_task', type: 'boolean', default: true })
    createHousekeepingTask: boolean;

    @Column({
        type: 'enum',
        enum: TransferStatus,
        default: TransferStatus.PENDING,
    })
    status: TransferStatus;

    @Column({ name: 'requested_by_user_id', type: 'uuid', nullable: true })
    requestedByUserId?: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'requested_by_user_id' })
    requestedBy?: User;

    @Column({ name: 'approved_by_user_id', type: 'uuid', nullable: true })
    approvedByUserId?: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'approved_by_user_id' })
    approvedBy?: User;

    @Column({ name: 'hotel_id', type: 'uuid', nullable: true })
    hotelId?: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
    completedAt?: Date;
}
