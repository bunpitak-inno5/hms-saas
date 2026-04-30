import { Entity, Column, ManyToOne, JoinColumn, PrimaryGeneratedColumn, Index } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Hotel } from '../hotels/hotel.entity';

@Entity('room_types')
@Index('IDX_ROOM_TYPE_CODE_UNIQUE', ['code'], {
    unique: true,
    where: '"deletedAt" IS NULL'
})
export class RoomType extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    hotelId: string;

    @Column()
    code: string;

    @Column()
    name: string;

    @Column('text', { nullable: true })
    description: string;

    @Column('decimal', { precision: 10, scale: 2 })
    basePrice: number;

    @Column('decimal', { precision: 10, scale: 2, default: 0 })
    pricePerHour: number;

    @Column('decimal', { precision: 10, scale: 2, default: 0 })
    temporaryPrice: number;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    promotionBasePrice: number;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    promotionPricePerHour: number;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    promotionTemporaryPrice: number;

    @Column('int', { default: 1 })
    guestPerRoom: number;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    pricePerExtraGuest: number;

    @Column('jsonb', { nullable: true, default: () => "'[]'" })
    amenities: string[];

    // Relations
    @ManyToOne(() => Hotel)
    @JoinColumn({ name: 'hotelId' })
    hotel: Hotel;
}