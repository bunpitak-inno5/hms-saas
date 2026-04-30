import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { RoomType } from './room-type.entity';
import { CreateRoomTypeDto, UpdateRoomTypeDto } from '../../../../packages/shared/src/dto/room-types/room-type.dto';
import { PageOptionsDto, PageDto, PageMetaDto, RoomTypePageOptionsDto } from '../../../../packages/shared/src';

@Injectable()
export class RoomTypesService extends BaseService<RoomType> {
    constructor(
        @InjectRepository(RoomType)
        private readonly roomTypeRepository: Repository<RoomType>,
    ) {
        super(roomTypeRepository);
    }

    async findWithPageDto(pageOptionsDto: RoomTypePageOptionsDto): Promise<PageDto<RoomType>> {
        const queryBuilder = this.roomTypeRepository.createQueryBuilder('roomType');

        if (pageOptionsDto.q) {
            queryBuilder.andWhere('(roomType.name ILIKE :q OR roomType.code ILIKE :q)', {
                q: `%${pageOptionsDto.q}%`
            });
        }

        if (pageOptionsDto.code) {
            queryBuilder.andWhere('roomType.code ILIKE :code', {
                code: `%${pageOptionsDto.code}%`
            });
        }

        if (pageOptionsDto.name) {
            queryBuilder.andWhere('roomType.name ILIKE :name', {
                name: `%${pageOptionsDto.name}%`
            });
        }

        queryBuilder
            .orderBy(`roomType.${pageOptionsDto.orderBy || 'createdAt'}`, pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }

    async findByHotel(hotelId: string): Promise<RoomType[]> {
        return await this.roomTypeRepository.find({
            where: { hotelId },
            relations: ['hotel']
        });
    }

    async findByCode(code: string): Promise<RoomType | null> {
        return await this.roomTypeRepository.findOne({
            where: { code },
            relations: ['hotel']
        });
    }

    async createRoomType(createRoomTypeDto: CreateRoomTypeDto): Promise<RoomType> {
        // ตรวจสอบรหัสประเภทห้องซ้ำ
        const existingRoomType = await this.roomTypeRepository.findOne({
            where: { code: createRoomTypeDto.code }
        });

        if (existingRoomType) {
            throw new ConflictException(`รหัสประเภทห้อง "${createRoomTypeDto.code}" มีอยู่ในระบบแล้ว`);
        }

        return await this.create(createRoomTypeDto);
    }

    async updateRoomType(id: string, updateRoomTypeDto: UpdateRoomTypeDto): Promise<RoomType> {
        // ถ้ามีการเปลี่ยนรหัสประเภทห้อง ต้องตรวจสอบว่าซ้ำกับประเภทห้องอื่นไหม
        if (updateRoomTypeDto.code) {
            const existingRoomType = await this.roomTypeRepository.findOne({
                where: { code: updateRoomTypeDto.code }
            });

            if (existingRoomType && existingRoomType.id !== id) {
                throw new ConflictException(`รหัสประเภทห้อง "${updateRoomTypeDto.code}" มีอยู่ในระบบแล้ว`);
            }
        }

        return await this.update(id, updateRoomTypeDto);
    }
}