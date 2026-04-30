import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { Vendor } from './vendor.entity';
import { PageOptionsDto, PageDto, PageMetaDto } from '../../../../packages/shared/src';

@Injectable()
export class VendorsService extends BaseService<Vendor> {
    constructor(
        @InjectRepository(Vendor)
        private readonly vendorRepository: Repository<Vendor>,
    ) {
        super(vendorRepository);
    }

    async findByHotel(hotelId: string): Promise<Vendor[]> {
        return await this.vendorRepository.find({
            where: { hotelId },
            order: { name: 'ASC' }
        });
    }

    async findWithPagination(hotelId: string, pageOptionsDto: PageOptionsDto): Promise<PageDto<Vendor>> {
        const queryBuilder = this.vendorRepository.createQueryBuilder('vendor');

        queryBuilder
            .where('vendor.hotelId = :hotelId', { hotelId });

        if (pageOptionsDto.q) {
            queryBuilder.andWhere('(vendor.name ILIKE :q OR vendor.contactName ILIKE :q OR vendor.phone ILIKE :q)', { q: `%${pageOptionsDto.q}%` });
        }

        queryBuilder
            .orderBy('vendor.name', pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }
}
