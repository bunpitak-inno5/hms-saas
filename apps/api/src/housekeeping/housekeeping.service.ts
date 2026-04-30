import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { Housekeeping } from './housekeeping.entity';
import { CreateHousekeepingDto, HousekeepingCriteriaDto, UpdateHousekeepingDto } from '../../../../packages/shared/src/dto/housekeeping/housekeeping.dto';

@Injectable()
export class HousekeepingService extends BaseService<Housekeeping> {
    constructor(
        @InjectRepository(Housekeeping)
        private readonly housekeepingRepository: Repository<Housekeeping>,
    ) {
        super(housekeepingRepository);
    }

    async findByRoom(roomId: string): Promise<Housekeeping[]> {
        return await this.housekeepingRepository.find({
            where: { roomId },
            relations: ['room', 'assignedToUser']
        });
    }

    async findByStatus(status: string): Promise<Housekeeping[]> {
        return await this.housekeepingRepository.find({
            where: { status },
            relations: ['room', 'assignedToUser']
        });
    }

    async findByAssignedUser(assignedToUserId: string): Promise<Housekeeping[]> {
        return await this.housekeepingRepository.find({
            where: { assignedToUserId },
            relations: ['room', 'assignedToUser']
        });
    }

    async createHousekeeping(createHousekeepingDto: CreateHousekeepingDto): Promise<Housekeeping> {
        createHousekeepingDto.createdAt = new Date();
        return await this.create(createHousekeepingDto);
    }

    async updateHousekeeping(id: string, updateHousekeepingDto: UpdateHousekeepingDto): Promise<Housekeeping> {
        const updatePayload: UpdateHousekeepingDto & { assignedToUserId?: string | null; } = {
            ...updateHousekeepingDto,
            updatedAt: new Date(),
        };

        if (updateHousekeepingDto.status === 'completed') {
            updatePayload.completedAt = new Date();
        }

        // Preserve assignee when updating other fields (e.g. status).
        // Only update/clear assignee if the client explicitly sends assignedToUserId.
        if ('assignedToUserId' in updateHousekeepingDto) {
            updatePayload.assignedToUserId = updateHousekeepingDto.assignedToUserId || null;
        }

        return await this.update(id, updatePayload);
    }

    async getStatistics() {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const [
            pendingTasks,
            inProgressTasks,
            completedTasksToday
        ] = await Promise.all([
            this.housekeepingRepository.count({ where: { status: 'pending' } }),
            this.housekeepingRepository.count({ where: { status: 'in_progress' } }),
            this.housekeepingRepository
                .createQueryBuilder('housekeeping')
                .where('housekeeping.status = :status', { status: 'completed' })
                .andWhere('housekeeping.completedAt >= :todayStart', { todayStart })
                .getCount()
        ]);

        return {
            roomsNeedingCleaning: 0, // TODO: Calculate from rooms that need cleaning
            inProgressTasks,
            pendingTasks,
            completedTasksToday,
            pendingDamageReports: 0, // TODO: Calculate from damage reports
            availableStaff: 0, // TODO: Calculate from users
        };
    }

    async findByCriteria(criteria: HousekeepingCriteriaDto) {
        const queryBuilder = this.housekeepingRepository.createQueryBuilder('housekeeping');

        if (criteria.startDate) {
            queryBuilder.andWhere(
                "DATE((housekeeping.createdAt AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') >= :startDate",
                { startDate: criteria.startDate }
            );
        }

        if (criteria.endDate) {
            queryBuilder.andWhere(
                "DATE((housekeeping.createdAt AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') <= :endDate",
                { endDate: criteria.endDate }
            );
        }

        if (criteria.status) {
            queryBuilder.andWhere('housekeeping.status = :status', { status: criteria.status });
        }

        if (criteria.type) {
            queryBuilder.andWhere('housekeeping.task = :task', { task: criteria.type });
        }

        if (criteria.assignedToUserId) {
            queryBuilder.andWhere('housekeeping.assignedToUserId = :assignedToUserId', { assignedToUserId: criteria.assignedToUserId });
        }

        if (criteria.name) {
            queryBuilder.andWhere('housekeeping.task LIKE :name', { name: `%${criteria.name}%` });
        }

        const [data, total] = await queryBuilder
            .orderBy('housekeeping.createdAt', 'DESC')
            .skip((criteria.page - 1) * criteria.limit)
            .take(criteria.limit)
            .getManyAndCount();

        return {
            data,
            total,
            page: criteria.page,
            limit: criteria.limit,
            totalPages: Math.ceil(total / criteria.limit),
        };
    }
}