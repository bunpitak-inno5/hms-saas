import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { Role } from '../roles/role.entity';

@Entity('users')
export class User extends BaseEntity {
    @Column()
    name: string;

    @Column({ unique: true })
    email: string;

    @Column({ select: false })
    password: string;

    @Column({ nullable: true, select: false })
    refreshToken: string;

    @Column({ nullable: true, unique: true })
    externalUserId: string | null;

    @Column({ nullable: true })
    externalTenantId: string | null;

    @Column({ nullable: true })
    roleId: string;

    @ManyToOne(() => Role)
    @JoinColumn({ name: 'roleId' })
    role: Role;

    @Column({ nullable: true })
    phone: string;

    @Column({
        type: 'enum',
        enum: ['active', 'inactive', 'suspended'],
        default: 'active'
    })
    status: string;
}
