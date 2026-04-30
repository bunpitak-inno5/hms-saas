import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Hotel } from '../hotels/hotel.entity';

@Entity('guests')
export class Guest extends BaseEntity {
    @Column()
    hotelId: string;

    @Column({ nullable: true })
    name: string;

    @Column({ nullable: true })
    phone: string;

    @Column({ nullable: true })
    email: string;

    @Column({ nullable: true })
    citizenId: string;

    @Column({ nullable: true })
    companyName: string;

    @Column({ nullable: true })
    taxId: string;

    @Column({ nullable: true })
    address: string;

    @Column({ nullable: true })
    subDistrict: string;

    @Column({ nullable: true })
    district: string;

    @Column({ nullable: true })
    province: string;

    @Column({ nullable: true })
    zipCode: string;

    @Column({ default: false })
    isTaxInvoiceRequired: boolean;

    // Relations
    @ManyToOne(() => Hotel)
    @JoinColumn({ name: 'hotelId' })
    hotel: Hotel;
}