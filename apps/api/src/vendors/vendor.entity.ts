import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';

@Entity('vendors')
export class Vendor extends BaseEntity {
    @Column()
    hotelId: string;

    @Column()
    name: string;

    @Column({ nullable: true })
    contactName: string;

    @Column({ nullable: true })
    phone: string;

    @Column({ nullable: true })
    email: string;

    @Column({ type: 'text', nullable: true })
    address: string;

    @Column({ nullable: true })
    taxId: string;

    @Column({ type: 'text', nullable: true })
    notes: string;
}
