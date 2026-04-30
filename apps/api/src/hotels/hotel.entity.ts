import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';

@Entity('hotels')
export class Hotel extends BaseEntity {
    @Column({ unique: true })
    code: string;

    @Column()
    name: string;

    @Column('text')
    address: string;

    @Column()
    timezone: string;

    @Column({ default: 'USD' })
    defaultCurrency: string;

    // Check-in/Check-out settings
    @Column({ type: 'time', default: '14:00:00' })
    checkinTime: string;

    @Column({ type: 'time', default: '12:00:00' })
    checkoutTime: string;

    @Column({ type: 'int', default: 30, comment: 'Minutes to round up for hourly billing' })
    hourlyRoundingMinutes: number;

    @Column({
        type: 'enum',
        enum: ['active', 'inactive'],
        default: 'active'
    })
    status: string;

    @Column({ type: 'int', default: 3, comment: 'Days to round up for temporary stay' })
    temporaryStay: number;

    @Column({ type: 'int', default: 120, comment: 'Room management refresh interval in seconds' })
    roomManagementRefreshInterval: number;

    @Column({ type: 'int', default: 60, comment: 'Minutes before checkout to show countdown timer' })
    checkoutCountdownMinutes: number;
}