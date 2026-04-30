import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { DamageItemMaster } from './damage-item-master.entity';
import { CreateDamageItemMasterDto, UpdateDamageItemMasterDto } from '../../../../packages/shared/src/dto/damage-items-master/damage-item-master.dto';
import { DamageItemMasterPageOptionsDto } from '../../../../packages/shared/src/dto/damage-items-master/damage-item-master-page-options.dto';
import { PageDto, PageMetaDto } from '../../../../packages/shared/src';

@Injectable()
export class DamageItemsMasterService extends BaseService<DamageItemMaster> {
    constructor(
        @InjectRepository(DamageItemMaster)
        private readonly damageItemMasterRepository: Repository<DamageItemMaster>,
    ) {
        super(damageItemMasterRepository);
    }

    async findWithPageDto(pageOptionsDto: DamageItemMasterPageOptionsDto): Promise<PageDto<DamageItemMaster>> {
        const queryBuilder = this.damageItemMasterRepository.createQueryBuilder('damage_item')
            .leftJoinAndSelect('damage_item.hotel', 'hotel');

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
            .orderBy('damage_item.createdAt', pageOptionsDto.order);

        if (!pageOptionsDto.isAll) {
            queryBuilder.skip(pageOptionsDto.skip)
                .take(pageOptionsDto.take);
        }

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }

    async findByHotel(hotelId: string): Promise<DamageItemMaster[]> {
        return await this.damageItemMasterRepository.find({
            where: { hotelId },
            relations: ['hotel']
        });
    }

    async findByCode(code: string): Promise<DamageItemMaster | null> {
        return await this.damageItemMasterRepository.findOne({
            where: { code },
            relations: ['hotel']
        });
    }

    async createDamageItemMaster(createDamageItemMasterDto: CreateDamageItemMasterDto): Promise<DamageItemMaster> {
        // Auto-generate code ถ้าไม่ได้ระบุ
        if (!createDamageItemMasterDto.code) {
            createDamageItemMasterDto.code = await this.generateDamageItemCode(createDamageItemMasterDto.hotelId);
        } else {
            // ถ้าระบุ code มาเอง ต้องตรวจสอบว่าซ้ำไหม
            const existingItem = await this.damageItemMasterRepository.findOne({
                where: { code: createDamageItemMasterDto.code }
            });

            if (existingItem) {
                throw new ConflictException(`รหัสรายการความเสียหาย "${createDamageItemMasterDto.code}" มีอยู่ในระบบแล้ว`);
            }
        }

        return await this.create(createDamageItemMasterDto);
    }

    async updateDamageItemMaster(id: string, updateDamageItemMasterDto: UpdateDamageItemMasterDto): Promise<DamageItemMaster> {
        // ถ้ามีการเปลี่ยนรหัส ต้องตรวจสอบว่าซ้ำกับรายการอื่นไหม
        if (updateDamageItemMasterDto.code) {
            const existingItem = await this.damageItemMasterRepository.findOne({
                where: { code: updateDamageItemMasterDto.code }
            });

            if (existingItem && existingItem.id !== id) {
                throw new ConflictException(`รหัสรายการความเสียหาย "${updateDamageItemMasterDto.code}" มีอยู่ในระบบแล้ว`);
            }
        }

        return await this.update(id, updateDamageItemMasterDto);
    }

    /**
     * Generate damage item code based on running number
     * Format: DMG-{NUMBER}
     * Example: DMG-001, DMG-002, DMG-003
     */
    private async generateDamageItemCode(hotelId: string): Promise<string> {
        const prefix = 'DMG';

        // หา running number สูงสุด
        const lastItem = await this.damageItemMasterRepository
            .createQueryBuilder('damage_item')
            .where('damage_item.hotelId = :hotelId', { hotelId })
            .andWhere('damage_item.code LIKE :pattern', { pattern: `${prefix}-%` })
            .orderBy('damage_item.code', 'DESC')
            .getOne();

        let nextNumber = 1;
        if (lastItem) {
            // Extract number from code (e.g., "DMG-042" -> 42)
            const match = lastItem.code.match(/-(\d+)$/);
            if (match) {
                nextNumber = parseInt(match[1], 10) + 1;
            }
        }

        // Format: DMG-001 (zero-padded to 3 digits)
        return `${prefix}-${nextNumber.toString().padStart(3, '0')}`;
    }
}