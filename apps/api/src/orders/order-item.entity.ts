import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Order } from './order.entity';
import { Product } from '../products/product.entity';

@Entity('order_items')
export class OrderItem extends BaseEntity {
    @Column()
    orderId: string;

    @Column({ nullable: true, type: 'uuid' })
    productId: string;

    @Column()
    name: string;

    @Column('decimal', { precision: 10, scale: 2 })
    price: number;

    @Column()
    quantity: number;

    @Column('decimal', { precision: 10, scale: 2 })
    total: number;

    @Column({ default: 'product' })
    type: string;

    @Column({ default: false })
    isCheckoutItem: boolean;

    // Relations
    @ManyToOne(() => Order, order => order.items, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'orderId' })
    order: Order;

    @ManyToOne(() => Product, { nullable: true })
    @JoinColumn({ name: 'productId' })
    product: Product;
}
