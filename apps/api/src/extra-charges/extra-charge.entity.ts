import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Room } from '../rooms/room.entity';
import { User } from '../users/user.entity';

export enum ExtraChargeCategory {
    OTHER = 'other',
    DAMAGE = 'damage',
    MINIBAR = 'minibar',
}

@Entity('extra_charges')
export class ExtraCharge extends BaseEntity {
    @Column()
    hotelId: string;

    @Column()
    roomId: string;

    @Column({
        type: 'enum',
        enum: ExtraChargeCategory,
    })
    category: ExtraChargeCategory;

    @Column()
    description: string;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    amount: number;

    @Column({ type: 'text', nullable: true })
    notes?: string;

    @Column()
    createdById: string;

    @Column({ nullable: true })
    billedInCheckoutId?: string;

    // Relations
    @ManyToOne(() => Room)
    @JoinColumn({ name: 'roomId' })
    room: Room;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'createdById' })
    createdBy: User;
}
