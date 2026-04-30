import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Province } from './entities/province.entity';
import { District } from './entities/district.entity';
import { SubDistrict } from './entities/sub-district.entity';

@Injectable()
export class AddressService {
  constructor(
    @InjectRepository(Province)
    private provinceRepository: Repository<Province>,
    @InjectRepository(District)
    private districtRepository: Repository<District>,
    @InjectRepository(SubDistrict)
    private subDistrictRepository: Repository<SubDistrict>,
  ) {}

  async searchAddress(query: string) {
    // Simple search implementation - can be optimized
    const subDistricts = await this.subDistrictRepository.find({
      where: [
        { nameTh: Like(`%${query}%`) },
        { nameEn: Like(`%${query}%`) },
        { zipCode: isNaN(Number(query)) ? undefined : Number(query) },
      ],
      take: 10,
      relations: ['district', 'district.province'],
    });

    return subDistricts.map(sd => ({
      subDistrict: sd.nameTh,
      district: sd.district.nameTh,
      province: sd.district.province.nameTh,
      zipCode: sd.zipCode,
      fullAddress: `${sd.nameTh} >> ${sd.district.nameTh} >> ${sd.district.province.nameTh} >> ${sd.zipCode}`
    }));
  }

  async getProvinces() {
    return this.provinceRepository.find();
  }

  async getDistricts(provinceId: number) {
    return this.districtRepository.find({ where: { provinceId } });
  }

  async getSubDistricts(districtId: number) {
    return this.subDistrictRepository.find({ where: { districtId } });
  }
}
