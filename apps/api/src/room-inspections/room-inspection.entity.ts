import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Room } from '../rooms/room.entity';
import { User } from '../users/user.entity';

@Entity('room_inspections')
export class RoomInspection extends BaseEntity {
    @Column({ nullable: true })
    hotelId: string;

    @Column()
    roomId: string;

    @Column({ nullable: true })
    inspectedByUserId: string;

    @Column('timestamp', { default: () => 'CURRENT_TIMESTAMP' })
    inspectionTime: Date;

    @Column({
        type: 'enum',
        enum: ['passed', 'failed', 'pending'],
        default: 'pending'
    })
    status: string;

    @Column('text', { nullable: true })
    notes: string;

    // Inspection details (JSONB for flexibility)
    @Column('jsonb', { nullable: true, default: () => "'[]'" })
    damageItems: Array<{
        itemId: string;
        itemName: string;
        description: string;
        quantity: number;
        repairCost: number;
        photos?: string[];
    }>;

    @Column('jsonb', { nullable: true, default: () => "'[]'" })
    minibarItems: Array<{
        productId: string;
        productName: string;
        quantity: number;
        unitPrice: number;
        total: number;
    }>;

    // Relations
    @ManyToOne(() => Room)
    @JoinColumn({ name: 'roomId' })
    room: Room;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'inspectedByUserId' })
    inspectedByUser: User;
}