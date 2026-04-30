import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Hotel } from '../hotels/hotel.entity';
import { RoomType } from 'src/room-types/room-type.entity';

@Entity('rooms')
export class Room extends BaseEntity {
    @Column()
    hotelId: string;

    @Column()
    roomTypeId: string;

    @ManyToOne(() => RoomType)
    @JoinColumn({ name: 'roomTypeId' })
    roomType: RoomType;

    @Column()
    number: string;

    @Column({
        type: 'enum',
        enum: ['available', 'occupied', 'reserved', 'maintenance', 'out-of-order'],
        default: 'available'
    })
    status: string;

    @Column({
        type: 'enum',
        enum: ['clean', 'dirty', 'inspected', 'cleaning'],
        default: 'clean',
        name: 'cleaningStatus' // database column name
    })
    cleanStatus: string; // property name to match frontend types


    @Column()
    floor: number;


    @Column({
        comment: 'สถานะ warm air',
        default: false
    })
    isReady: boolean;

    // Relations
    @ManyToOne(() => Hotel)
    @JoinColumn({ name: 'hotelId' })
    hotel: Hotel;
}