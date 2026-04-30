import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Hotel } from '../hotels/hotel.entity';

@Entity('products')
@Index('IDX_PRODUCT_CODE_UNIQUE', ['code'], {
    unique: true,
    where: '"deletedAt" IS NULL'
})
export class Product extends BaseEntity {
    @Column()
    hotelId: string;

    @Column()
    code: string;

    @Column()
    name: string;

    @Column('decimal', { precision: 10, scale: 2 })
    price: number;

    @Column()
    type: string;

    @Column({ default: false })
    isStockItem: boolean;

    @Column({ default: 0 })
    stockQuantity: number;

    // Relations
    @ManyToOne(() => Hotel)
    @JoinColumn({ name: 'hotelId' })
    hotel: Hotel;
}