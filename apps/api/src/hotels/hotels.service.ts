import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { Hotel } from './hotel.entity';
import { CreateHotelDto, UpdateHotelDto } from '../../../../packages/shared/src/dto/hotels/hotel.dto';

@Injectable()
export class HotelsService extends BaseService<Hotel> {
    constructor(
        @InjectRepository(Hotel)
        private readonly hotelRepository: Repository<Hotel>,
    ) {
        super(hotelRepository);
    }

    async findByCode(code: string): Promise<Hotel | null> {
        return await this.hotelRepository.findOne({
            where: { code }
        });
    }

    async createHotel(createHotelDto: CreateHotelDto): Promise<Hotel> {
        return await this.create(createHotelDto);
    }

    async updateHotel(id: string, updateHotelDto: UpdateHotelDto): Promise<Hotel> {
        return await this.update(id, updateHotelDto);
    }
}