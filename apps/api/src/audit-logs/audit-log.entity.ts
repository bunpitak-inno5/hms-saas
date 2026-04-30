import { User } from 'src/users/user.entity';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';

@Entity('audit_logs')
export class AuditLog {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @CreateDateColumn()
    createdAt: Date;

    @ManyToOne(() => User, (user) => user.id, { nullable: true })
    @JoinColumn()
    createdBy: string;

    @Column({ type: 'enum', enum: ['create', 'update', 'delete'] })
    type: 'create' | 'update' | 'delete';

    @Column({ type: 'jsonb', nullable: true })
    details: Record<string, any>;

    @Column({ nullable: false })
    feature: string;
}
