import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Hotel } from '../hotels/hotel.entity';
import { Guest } from '../guests/guest.entity';
import { Room } from '../rooms/room.entity';

@Entity('reservations')
export class Reservation extends BaseEntity {
    @Column({ unique: true })
    bookingNumber: string;

    @Column()
    hotelId: string;

    @Column()
    guestId: string;

    @Column()
    roomId: string;

    @Column('timestamp')
    arrivalDate: Date;

    @Column('timestamp')
    departureDate: Date;

    @Column({
        type: 'enum',
        enum: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled', 'no_show'],
        default: 'pending'
    })
    status: string;

    @Column({ nullable: true })
    licensePlate: string;

    @Column({ nullable: true })
    note: string;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    depositAmount: number;

    @Column({
        type: 'enum',
        enum: ['daily', 'hourly', 'temporary'],
        default: 'daily'
    })
    billingType: string;

    @Column({ type: 'timestamp', nullable: true })
    checkinTime: Date;

    @Column({ type: 'timestamp', nullable: true })
    checkoutTime: Date;

    @Column({ type: 'int', nullable: true })
    hours: number;

    // Relations
    @ManyToOne(() => Hotel)
    @JoinColumn({ name: 'hotelId' })
    hotel: Hotel;

    @ManyToOne(() => Guest)
    @JoinColumn({ name: 'guestId' })
    guest: Guest;

    @ManyToOne(() => Room)
    @JoinColumn({ name: 'roomId' })
    room: Room;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    roomPrice?: number;

    @Column({ nullable: true, comment: 'cash = เงินสด, card = บัตรเครดิต/เดบิต, transfer = โอนเงิน' })
    paymentMethod?: string;

    @Column({ type: 'int', nullable: true })
    numberOfGuests?: number;

    @Column({ type: 'text', nullable: true })
    specialRequests?: string;
}