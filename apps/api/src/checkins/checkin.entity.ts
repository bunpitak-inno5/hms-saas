import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Reservation } from '../reservations/reservation.entity';
import { Guest } from '../guests/guest.entity';
import { Room } from '../rooms/room.entity';
import { User } from '../users/user.entity';

@Entity('checkins')
export class Checkin extends BaseEntity {
    @Column({ nullable: true })
    hotelId: string;

    @Column({ nullable: true })
    reservationId: string;

    @Column({ nullable: true })
    guestId: string;

    @Column()
    roomId: string;

    @Column({ type: 'int', default: 2 })
    numberOfGuests: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    depositAmount: number;

    @Column({ type: 'varchar', length: 20, default: 'daily' })
    billingType: 'daily' | 'hourly' | 'temporary';

    @Column('timestamp')
    checkinTime: Date;

    @Column('timestamp')
    checkoutTime: Date;

    @Column()
    registeredByUserId: string;

    @Column({ nullable: true })
    licensePlate: string;

    // Relations
    @ManyToOne(() => Reservation)
    @JoinColumn({ name: 'reservationId' })
    reservation: Reservation;

    @ManyToOne(() => Guest)
    @JoinColumn({ name: 'guestId' })
    guest: Guest;

    @ManyToOne(() => Room)
    @JoinColumn({ name: 'roomId' })
    room: Room;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'registeredByUserId' })
    registeredByUser: User;

    @Column({ nullable: true, comment: 'cash = เงินสด, card = บัตรเครดิต/เดบิต, transfer = โอนเงิน' })
    paymentMethod?: string;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    roomPrice?: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    reservationPrice?: number;

    @Column({ nullable: true })
    specialRequests?: string;
}