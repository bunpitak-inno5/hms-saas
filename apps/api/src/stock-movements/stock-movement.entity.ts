import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Hotel } from '../hotels/hotel.entity';
import { Product } from '../products/product.entity';
import { User } from '../users/user.entity';
import { StockMovementType, StockMovementReason } from '../../../../packages/shared/src';

@Entity('stock_movements')
export class StockMovement extends BaseEntity {
    @Column()
    hotelId: string;

    @Column()
    productId: string;

    @Column({
        type: 'enum',
        enum: StockMovementType
    })
    type: StockMovementType;

    @Column({
        type: 'enum',
        enum: StockMovementReason
    })
    reason: StockMovementReason;

    @Column('int')
    quantity: number; // จำนวนที่เปลี่ยนแปลง (เสมอเป็นบวก)

    @Column('int')
    balanceBefore: number; // ยอดก่อนปรับ

    @Column('int')
    balanceAfter: number; // ยอดหลังปรับ

    @Column({ nullable: true })
    referenceId: string; // ID อ้างอิง เช่น OrderID, ExpenseID

    @Column({ nullable: true })
    referenceType: string; // ประเภทอ้างอิง เช่น 'ORDER', 'EXPENSE'

    @Column({ nullable: true })
    notes: string;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    unitCost: number;

    @Column({ nullable: true })
    createdById: string;

    // Relations
    @ManyToOne(() => Hotel)
    @JoinColumn({ name: 'hotelId' })
    hotel: Hotel;

    @ManyToOne(() => Product)
    @JoinColumn({ name: 'productId' })
    product: Product;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'createdById' })
    createdBy: User;
}
