import { Entity, Column, PrimaryColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { Province } from './province.entity';
import { SubDistrict } from './sub-district.entity';

@Entity('districts')
export class District {
    @PrimaryColumn()
    id: number;

    @Column()
    nameTh: string;

    @Column()
    nameEn: string;

    @Column()
    provinceId: number;

    @ManyToOne(() => Province, (province) => province.districts)
    @JoinColumn({ name: 'provinceId' })
    province: Province;

    @OneToMany(() => SubDistrict, (subDistrict) => subDistrict.district)
    subDistricts: SubDistrict[];
}
