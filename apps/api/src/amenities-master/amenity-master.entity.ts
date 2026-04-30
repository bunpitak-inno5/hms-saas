import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Hotel } from '../hotels/hotel.entity';

@Entity('amenities_master')
@Index('IDX_AMENITY_CODE_UNIQUE', ['code'], {
    unique: true,
    where: '"deletedAt" IS NULL'
})
export class AmenityMaster extends BaseEntity {
    @Column()
    hotelId: string;

    @Column()
    code: string;

    @Column()
    name: string;

    @Column('text', { nullable: true })
    description: string;

    // Relations
    @ManyToOne(() => Hotel)
    @JoinColumn({ name: 'hotelId' })
    hotel: Hotel;
}
