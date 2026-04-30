import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Hotel } from '../hotels/hotel.entity';

@Entity('damage_items_master')
@Index('IDX_DAMAGE_ITEM_CODE_UNIQUE', ['code'], {
    unique: true,
    where: '"deletedAt" IS NULL'
})
export class DamageItemMaster extends BaseEntity {
    @Column()
    hotelId: string;

    @Column()
    code: string;

    @Column()
    name: string;

    @Column('decimal', { precision: 10, scale: 2 })
    defaultChargePrice: number;

    @Column({ nullable: true })
    productId: string;

    // Relations
    @ManyToOne(() => Hotel)
    @JoinColumn({ name: 'hotelId' })
    hotel: Hotel;
}