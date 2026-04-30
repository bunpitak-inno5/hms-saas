import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExtraCharge } from './extra-charge.entity';

type CreateExtraChargeDto = {
    roomId: string;
    category: string;
    description: string;
    amount: number;
    notes?: string;
};

type UpdateExtraChargeDto = {
    category?: string;
    description?: string;
    amount?: number;
    notes?: string;
};

type ExtraChargeDto = {
    id: string;
    roomId: string;
    category: string;
    description: string;
    amount: number;
    notes?: string;
    createdBy: {
        id: string;
        name: string;
        role: string;
    };
    createdAt: string;
    updatedAt: string;
};

@Injectable()
export class ExtraChargesService {
    constructor(
        @InjectRepository(ExtraCharge)
        private readonly repository: Repository<ExtraCharge>,
    ) { }

    async create(hotelId: string, dto: CreateExtraChargeDto, userId: string): Promise<ExtraChargeDto> {
        const charge = this.repository.create({
            hotelId,
            roomId: dto.roomId,
            category: dto.category as any,
            description: dto.description,
            amount: dto.amount,
            notes: dto.notes,
            createdById: userId,
        });

        const saved = await this.repository.save(charge);
        return await this.findOneWithRelations(saved.id);
    }

    async findByRoom(roomId: string): Promise<ExtraChargeDto[]> {
        const charges = await this.repository.find({
            where: {
                roomId,
                billedInCheckoutId: null,
            },
            relations: ['createdBy'],
            order: { createdAt: 'DESC' },
        });

        return charges.map(c => this.toDto(c));
    }

    async getTotalByRoom(roomId: string): Promise<number> {
        const result = await this.repository
            .createQueryBuilder('charge')
            .select('SUM(charge.amount)', 'total')
            .where('charge.roomId = :roomId', { roomId })
            .andWhere('charge.billedInCheckoutId IS NULL')
            .getRawOne();

        return parseFloat(result?.total || '0');
    }

    async findOne(id: string): Promise<ExtraChargeDto> {
        const charge = await this.repository.findOne({
            where: { id },
            relations: ['createdBy'],
        });

        if (!charge) {
            throw new NotFoundException(`Extra charge with ID ${id} not found`);
        }

        return this.toDto(charge);
    }

    async update(id: string, dto: UpdateExtraChargeDto): Promise<ExtraChargeDto> {
        const charge = await this.repository.findOne({ where: { id } });
        if (!charge) {
            throw new NotFoundException(`Extra charge with ID ${id} not found`);
        }

        if (charge.billedInCheckoutId) {
            throw new BadRequestException('Cannot update already billed extra charge');
        }

        Object.assign(charge, dto);
        await this.repository.save(charge);

        return await this.findOneWithRelations(id);
    }

    async delete(id: string): Promise<void> {
        const charge = await this.repository.findOne({ where: { id } });
        if (!charge) {
            throw new NotFoundException(`Extra charge with ID ${id} not found`);
        }

        if (charge.billedInCheckoutId) {
            throw new BadRequestException('Cannot delete already billed extra charge');
        }

        await this.repository.delete(id);
    }

    async markAsBilled(roomId: string, checkoutId: string): Promise<void> {
        await this.repository.update(
            {
                roomId,
                billedInCheckoutId: null,
            },
            {
                billedInCheckoutId: checkoutId,
            }
        );
    }

    private async findOneWithRelations(id: string): Promise<ExtraChargeDto> {
        const charge = await this.repository.findOne({
            where: { id },
            relations: ['createdBy'],
        });

        if (!charge) {
            throw new NotFoundException(`Extra charge with ID ${id} not found`);
        }

        return this.toDto(charge);
    }

    private toDto(charge: ExtraCharge): ExtraChargeDto {
        return {
            id: charge.id,
            roomId: charge.roomId,
            category: charge.category,
            description: charge.description,
            amount: Number(charge.amount),
            notes: charge.notes,
            createdBy: {
                id: charge.createdBy.id,
                name: charge.createdBy.name,
                role: charge.createdBy.role?.name || 'Unknown',
            },
            createdAt: charge.createdAt.toISOString(),
            updatedAt: charge.updatedAt.toISOString(),
        };
    }
}
