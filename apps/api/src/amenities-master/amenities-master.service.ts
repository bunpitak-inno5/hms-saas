import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { AmenityMaster } from './amenity-master.entity';
import { 
    CreateAmenityMasterDto, 
    UpdateAmenityMasterDto, 
    AmenityMasterPageOptionsDto, 
    PageDto, 
    PageMetaDto 
} from '../../../../packages/shared/src';

@Injectable()
export class AmenitiesMasterService extends BaseService<AmenityMaster> {
    constructor(
        @InjectRepository(AmenityMaster)
        private readonly amenityMasterRepository: Repository<AmenityMaster>,
    ) {
        super(amenityMasterRepository);
    }

    async findWithPageDto(pageOptionsDto: AmenityMasterPageOptionsDto): Promise<PageDto<AmenityMaster>> {
        const queryBuilder = this.amenityMasterRepository.createQueryBuilder('amenity')
            .leftJoinAndSelect('amenity.hotel', 'hotel');

        if (pageOptionsDto.code) {
            queryBuilder.andWhere({ code: ILike(`%${pageOptionsDto.code}%`) });
        }

        if (pageOptionsDto.name) {
            queryBuilder.andWhere({ name: ILike(`%${pageOptionsDto.name}%`) });
        }

        if (pageOptionsDto.hotelId) {
            queryBuilder.andWhere({ hotelId: pageOptionsDto.hotelId });
        }

        queryBuilder
            .orderBy('amenity.createdAt', pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }

    async findByHotel(hotelId: string): Promise<AmenityMaster[]> {
        return await this.amenityMasterRepository.find({
            where: { hotelId },
            relations: ['hotel']
        });
    }

    async findByCode(code: string): Promise<AmenityMaster | null> {
        return await this.amenityMasterRepository.findOne({
            where: { code },
            relations: ['hotel']
        });
    }

    async createAmenityMaster(createAmenityMasterDto: CreateAmenityMasterDto): Promise<AmenityMaster> {
        // Auto-generate code ถ้าไม่ได้ระบุ
        if (!createAmenityMasterDto.code) {
            createAmenityMasterDto.code = await this.generateAmenityCode(createAmenityMasterDto.hotelId);
        } else {
            // ถ้าระบุ code มาเอง ต้องตรวจสอบว่าซ้ำไหม
            const existingItem = await this.amenityMasterRepository.findOne({
                where: { code: createAmenityMasterDto.code }
            });

            if (existingItem) {
                throw new ConflictException(`รหัสสิ่งอำนวยความสะดวก "${createAmenityMasterDto.code}" มีอยู่ในระบบแล้ว`);
            }
        }

        return await this.create(createAmenityMasterDto);
    }

    async updateAmenityMaster(id: string, updateAmenityMasterDto: UpdateAmenityMasterDto): Promise<AmenityMaster> {
        // ถ้ามีการเปลี่ยนรหัส ต้องตรวจสอบว่าซ้ำกับรายการอื่นไหม
        if (updateAmenityMasterDto.code) {
            const existingItem = await this.amenityMasterRepository.findOne({
                where: { code: updateAmenityMasterDto.code }
            });

            if (existingItem && existingItem.id !== id) {
                throw new ConflictException(`รหัสสิ่งอำนวยความสะดวก "${updateAmenityMasterDto.code}" มีอยู่ในระบบแล้ว`);
            }
        }

        return await this.update(id, updateAmenityMasterDto);
    }

    /**
     * Generate amenity code based on running number
     * Format: AM-{NUMBER}
     * Example: AM-001, AM-002, AM-003
     */
    private async generateAmenityCode(hotelId: string): Promise<string> {
        const prefix = 'AM';

        // หา running number สูงสุด
        const lastItem = await this.amenityMasterRepository
            .createQueryBuilder('amenity')
            .where('amenity.hotelId = :hotelId', { hotelId })
            .andWhere('amenity.code LIKE :pattern', { pattern: `${prefix}-%` })
            .orderBy('amenity.code', 'DESC')
            .getOne();

        let nextNumber = 1;
        if (lastItem) {
            // Extract number from code (e.g., "AM-042" -> 42)
            const match = lastItem.code.match(/-(\d+)$/);
            if (match) {
                nextNumber = parseInt(match[1], 10) + 1;
            }
        }

        // Format: AM-001 (zero-padded to 3 digits)
        return `${prefix}-${nextNumber.toString().padStart(3, '0')}`;
    }
}
