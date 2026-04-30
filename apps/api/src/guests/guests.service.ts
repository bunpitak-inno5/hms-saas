import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { Guest } from './guest.entity';
import { CreateGuestDto, UpdateGuestDto } from '../../../../packages/shared/src/dto/guests/guest.dto';

@Injectable()
export class GuestsService extends BaseService<Guest> {
    constructor(
        @InjectRepository(Guest)
        private readonly guestRepository: Repository<Guest>,
    ) {
        super(guestRepository);
    }

    async findByHotel(hotelId: string): Promise<Guest[]> {
        return await this.guestRepository.find({
            where: { hotelId },
            relations: ['hotel']
        });
    }

    async findByEmail(email: string): Promise<Guest | null> {
        return await this.guestRepository.findOne({
            where: { email },
            relations: ['hotel']
        });
    }

    async findByPhone(phone: string): Promise<Guest[]> {
        return await this.guestRepository.find({
            where: { phone },
            relations: ['hotel']
        });
    }

    async createGuest(createGuestDto: CreateGuestDto): Promise<Guest> {
        return await this.create(createGuestDto);
    }

    async updateGuest(id: string, updateGuestDto: UpdateGuestDto): Promise<Guest> {
        return await this.update(id, updateGuestDto);
    }
}