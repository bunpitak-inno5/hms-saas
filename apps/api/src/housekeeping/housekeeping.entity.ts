import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Room } from '../rooms/room.entity';
import { User } from '../users/user.entity';

@Entity('housekeeping')
export class Housekeeping extends BaseEntity {
    @Column({ nullable: true })
    hotelId: string;

    @Column()
    roomId: string;

    @Column()
    task: string;

    @Column({
        type: 'enum',
        enum: ['pending', 'in_progress', 'completed', 'cancelled'],
        default: 'pending'
    })
    status: string;

    @Column({ nullable: true })
    previousRoomStatus: string;

    @Column({
        type: 'enum',
        enum: ['manual', 'checkout', 'transfer'],
        default: 'manual'
    })
    source: string;

    @Column({ nullable: true })
    assignedToUserId: string;

    @Column('timestamp', { nullable: true })
    scheduledAt: Date;

    @Column('timestamp', { nullable: true })
    completedAt: Date;

    // Relations
    @ManyToOne(() => Room)
    @JoinColumn({ name: 'roomId' })
    room: Room;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'assignedToUserId' })
    assignedToUser: User;

    @Column({ type: 'text', nullable: true })
    notes: string;
}