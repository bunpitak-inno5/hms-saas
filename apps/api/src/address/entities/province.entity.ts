import { Entity, Column, PrimaryColumn, OneToMany } from 'typeorm';
import { District } from './district.entity';

@Entity('provinces')
export class Province {
    @PrimaryColumn()
    id: number;

    @Column()
    nameTh: string;

    @Column()
    nameEn: string;

    @OneToMany(() => District, (district) => district.province)
    districts: District[];
}
