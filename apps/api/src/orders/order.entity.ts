import { Entity, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { OrderItem } from './order-item.entity';
import { Room } from '../rooms/room.entity';
import { Checkin } from '../checkins/checkin.entity';

export enum OrderStatus {
    PENDING = 'PENDING',
    PAID = 'PAID',
    CANCELLED = 'CANCELLED',
}

@Entity('orders')
export class Order extends BaseEntity {
    @Column()
    hotelId: string;

    @Column()
    roomId: string;

    @Column({ nullable: true })
    checkinId: string;

    @Column({
        type: 'enum',
        enum: OrderStatus,
        default: OrderStatus.PENDING
    })
    status: OrderStatus;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    totalAmount: number;

    @Column({ type: 'text', nullable: true })
    notes: string;

    // Relations
    @OneToMany(() => OrderItem, item => item.order, { cascade: true })
    items: OrderItem[];

    @ManyToOne(() => Room)
    @JoinColumn({ name: 'roomId' })
    room: Room;

    @ManyToOne(() => Checkin, { nullable: true })
    @JoinColumn({ name: 'checkinId' })
    checkin: Checkin;
}
