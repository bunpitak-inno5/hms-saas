import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Billing } from './billing.entity';

@Entity('billing_details')
export class BillingDetail extends BaseEntity {
    @Column()
    billingId: string;

    @Column()
    itemType: string;

    @Column()
    description: string;

    @Column({ type: 'int' })
    quantity: number;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    unitPrice: number;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    amount: number;

    @Column({ nullable: true })
    productId?: string;

    @Column({ type: 'text', nullable: true })
    notes?: string;

    // Relations
    @ManyToOne(() => Billing, (billing) => billing.details, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'billingId' })
    billing: Billing;
}
