import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Room } from '../rooms/room.entity';
import { User } from '../users/user.entity';
import { Hotel } from '../hotels/hotel.entity';

@Entity('maintenance_tasks')
export class MaintenanceTask extends BaseEntity {
    @Column()
    hotelId: string;

    @Column()
    roomId: string;

    @Column({ nullable: true })
    damageReportId: string;

    @Column()
    title: string;

    @Column('text', { nullable: true })
    description: string;

    @Column({
        type: 'enum',
        enum: ['repair', 'replacement', 'inspection', 'preventive', 'emergency', 'other'],
        default: 'repair'
    })
    taskType: string;

    @Column({
        type: 'enum',
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium'
    })
    priority: string;

    @Column({
        type: 'enum',
        enum: ['pending', 'assigned', 'in_progress', 'completed', 'cancelled', 'on_hold'],
        default: 'pending'
    })
    status: string;

    @Column()
    previousRoomStatus: string;

    @Column({ nullable: true })
    assignedToUserId: string;

    @Column({ type: 'boolean', default: false, name: 'is_external_contractor' })
    isExternalContractor: boolean;

    @Column({ nullable: true, name: 'external_contractor_name' })
    externalContractorName: string;

    @Column('timestamp', { nullable: true })
    scheduledAt: Date;

    @Column('timestamp', { nullable: true })
    completedAt: Date;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    estimatedCost: number;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    actualCost: number;

    @Column('text', { nullable: true })
    notes: string;

    // Relations
    @ManyToOne(() => Hotel)
    @JoinColumn({ name: 'hotelId' })
    hotel: Hotel;

    @ManyToOne(() => Room)
    @JoinColumn({ name: 'roomId' })
    room: Room;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'assignedToUserId' })
    assignedToUser: User;

    // Note: DamageReport relation will be added when DamageReport entity is created
    // @ManyToOne(() => DamageReport, { nullable: true })
    // @JoinColumn({ name: 'damageReportId' })
    // damageReport: DamageReport;
}
