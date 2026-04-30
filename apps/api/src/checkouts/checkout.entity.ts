import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { RoomInspection } from '../room-inspections/room-inspection.entity';
import { Checkin } from '../checkins/checkin.entity';

@Entity('checkouts')
export class Checkout extends BaseEntity {
    @Column()
    hotelId: string;

    @Column()
    roomId: string;

    @Column()
    roomNumber: string;

    @Column()
    guestName: string;

    @Column({ nullable: true })
    guestPhone?: string;

    @Column({ nullable: true })
    checkinId?: string;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    depositAmount: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    discount: number;

    @Column({ type: 'timestamp' })
    checkInDate: Date;

    @Column({ type: 'timestamp' })
    checkOutDate: Date;

    @Column('jsonb', { default: () => "'[]'" })
    charges: Array<{
        id: string;
        type: string;
        description: string;
        quantity: number;
        unitPrice: number;
        amount: number;
        productId?: string;
    }>;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    totalAmount: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    paidAmount: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
    receivedAmount?: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
    changeAmount?: number;

    @Column({ type: 'varchar', length: 20, default: 'daily' })
    billingType: 'daily' | 'hourly' | 'temporary';

    @Column({ nullable: true, comment: 'cash = เงินสด, card = บัตรเครดิต/เดบิต, transfer = โอนเงิน' })
    paymentMethod?: string;

    @Column({ type: 'text', nullable: true })
    paymentNote?: string;

    @Column({
        type: 'enum',
        enum: ['active', 'completed', 'cancelled'],
        default: 'active'
    })
    status: string;

    @Column({ nullable: true })
    inspectionId?: string;

    // Relations
    @ManyToOne(() => RoomInspection, { nullable: true })
    @JoinColumn({ name: 'inspectionId' })
    inspection?: RoomInspection;

    @ManyToOne(() => Checkin, { nullable: true })
    @JoinColumn({ name: 'checkinId' })
    checkin?: Checkin;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    roomPrice?: number;
}
