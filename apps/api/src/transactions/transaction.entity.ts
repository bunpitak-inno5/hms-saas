import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Hotel } from '../hotels/hotel.entity';
import { Room } from '../rooms/room.entity';
import { Vendor } from '../vendors/vendor.entity';
import { User } from '../users/user.entity';
import { TransactionType, TransactionCategory } from '../../../../packages/shared/src';
import { TransactionItem } from './transaction-item.entity';

@Entity('transactions')
export class Transaction extends BaseEntity {
    @Column()
    hotelId: string;

    @Column({
        type: 'enum',
        enum: TransactionType
    })
    type: TransactionType;

    @Column({
        type: 'enum',
        enum: TransactionCategory
    })
    category: TransactionCategory;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    amount: number;

    @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    transactionDate: Date;

    @Column({ nullable: true })
    paymentMethod: string;

    @Column({ nullable: true })
    referenceId: string; // CheckoutID, StockMovementID

    @Column({ nullable: true })
    referenceType: string; // CHECKOUT, STOCK_MOVEMENT, MANUAL

    @Column({ nullable: true })
    relatedRoomId: string;

    @Column({ nullable: true })
    vendorId: string;

    @Column({ type: 'text', nullable: true })
    notes: string;

    @Column({ nullable: true })
    createdById: string;

    @Column({ nullable: true })
    billingId: string;

    @Column({ type: 'boolean', default: false })
    isCancelled: boolean;

    // Relations
    @ManyToOne(() => Hotel)
    @JoinColumn({ name: 'hotelId' })
    hotel: Hotel;

    @ManyToOne(() => Room)
    @JoinColumn({ name: 'relatedRoomId' })
    relatedRoom: Room;

    @ManyToOne(() => Vendor)
    @JoinColumn({ name: 'vendorId' })
    vendor: Vendor;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'createdById' })
    createdBy: User;

    @OneToMany(() => TransactionItem, (item) => item.transaction, { cascade: true })
    items: TransactionItem[];
}
