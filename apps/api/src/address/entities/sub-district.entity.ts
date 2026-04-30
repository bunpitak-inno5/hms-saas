import { Entity, Column, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { District } from './district.entity';

@Entity('sub_districts')
export class SubDistrict {
  @PrimaryColumn()
  id: number;

  @Column()
  nameTh: string;

  @Column()
  nameEn: string;

  @Column()
  zipCode: number;

  @Column()
  districtId: number;

  @ManyToOne(() => District, (district) => district.subDistricts)
  @JoinColumn({ name: 'districtId' })
  district: District;
}
