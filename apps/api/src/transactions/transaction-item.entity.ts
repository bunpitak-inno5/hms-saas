import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Transaction } from './transaction.entity';
import { Product } from '../products/product.entity';
import { TransactionCategory } from '../../../../packages/shared/src';

@Entity('transaction_items')
export class TransactionItem extends BaseEntity {
    @Column()
    transactionId: string;

    @Column({ nullable: true })
    productId: string;

    @Column()
    name: string;

    @Column('int')
    quantity: number;

    @Column('decimal', { precision: 10, scale: 2 })
    unitPrice: number;

    @Column('decimal', { precision: 10, scale: 2 })
    totalPrice: number;

    @Column({ nullable: true })
    sku: string;

    @Column({
        type: 'enum',
        enum: TransactionCategory,
        nullable: true
    })
    category: TransactionCategory;

    // Relations
    @ManyToOne(() => Transaction, (transaction) => transaction.items, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'transactionId' })
    transaction: Transaction; @ManyToOne(() => Product)
    @JoinColumn({ name: 'productId' })
    product: Product;
}
