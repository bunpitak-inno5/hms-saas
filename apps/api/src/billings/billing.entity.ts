import { Entity, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { BillingDetail } from './billing-detail.entity';
import { Checkin } from '../checkins/checkin.entity';
import { RoomInspection } from '../room-inspections/room-inspection.entity';

@Entity('billings')
export class Billing extends BaseEntity {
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

    @Column({ type: 'timestamp' })
    checkInDate: Date;

    @Column({ type: 'timestamp' })
    checkOutDate: Date;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    totalAmount: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    discount: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, nullable: true })
    depositAmount?: number;  // เงินมัดจำ (ถ้ามี)

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    paidAmount: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
    receivedAmount?: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
    changeAmount?: number;

    @Column({ type: 'varchar', length: 20, default: 'daily' })
    billingType: 'daily' | 'hourly' | 'temporary';

    @Column({
        type: 'enum',
        enum: ['pending', 'paid', 'partial'],
        default: 'pending'
    })
    paymentStatus: string;

    @Column({ nullable: true })
    paymentMethod?: string;

    @Column({ type: 'text', nullable: true })
    paymentNote?: string;

    @Column({ nullable: true })
    receiptNumber?: string;

    @Column({ nullable: true })
    inspectionId?: string;

    @Column({ nullable: true })
    checkinId?: string;

    @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    billedAt: Date;

    @Column({ type: 'boolean', default: false })
    isCancelled: boolean;

    // Relations
    @OneToMany(() => BillingDetail, detail => detail.billing, {
        cascade: true,
        eager: true
    })
    details: BillingDetail[];

    @ManyToOne(() => RoomInspection, { nullable: true })
    @JoinColumn({ name: 'inspectionId' })
    inspection?: RoomInspection;

    @ManyToOne(() => Checkin, { nullable: true })
    @JoinColumn({ name: 'checkinId' })
    checkin?: Checkin;
}
