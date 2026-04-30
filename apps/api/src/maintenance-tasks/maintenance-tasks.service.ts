import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { MaintenanceTask } from './maintenance-task.entity';
import { CreateMaintenanceTaskDto, UpdateMaintenanceTaskDto, MaintenanceTaskCriteriaDto } from '../../../../packages/shared/src/dto/maintenance-tasks/maintenance-task.dto';
import { Room } from 'src/rooms/room.entity';

@Injectable()
export class MaintenanceTasksService extends BaseService<MaintenanceTask> {
    constructor(
        @InjectRepository(MaintenanceTask)
        private readonly maintenanceTaskRepository: Repository<MaintenanceTask>,
        @InjectRepository(Room)
        private readonly roomRepository: Repository<Room>
    ) {
        super(maintenanceTaskRepository);
    }

    /**
     * Find all maintenance tasks for a specific hotel
     */
    async findByHotel(hotelId: string): Promise<MaintenanceTask[]> {
        return await this.maintenanceTaskRepository.find({
            where: { hotelId },
            relations: ['room', 'assignedToUser'],
            order: { createdAt: 'DESC' }
        });
    }

    /**
     * Find all maintenance tasks for a specific room
     */
    async findByRoom(roomId: string): Promise<MaintenanceTask[]> {
        return await this.maintenanceTaskRepository.find({
            where: { roomId },
            relations: ['room', 'assignedToUser'],
            order: { createdAt: 'DESC' }
        });
    }

    /**
     * Find maintenance tasks by status
     */
    async findByStatus(status: string): Promise<MaintenanceTask[]> {
        return await this.maintenanceTaskRepository.find({
            where: { status },
            relations: ['room', 'assignedToUser'],
            order: { createdAt: 'DESC' }
        });
    }

    /**
     * Find maintenance tasks by priority
     */
    async findByPriority(priority: string): Promise<MaintenanceTask[]> {
        return await this.maintenanceTaskRepository.find({
            where: { priority },
            relations: ['room', 'assignedToUser'],
            order: { createdAt: 'DESC' }
        });
    }

    /**
     * Find maintenance tasks assigned to a specific user
     */
    async findByAssignedUser(assignedToUserId: string): Promise<MaintenanceTask[]> {
        return await this.maintenanceTaskRepository.find({
            where: { assignedToUserId },
            relations: ['room', 'assignedToUser'],
            order: { scheduledAt: 'ASC' }
        });
    }

    /**
     * Find maintenance tasks by damage report
     */
    async findByDamageReport(damageReportId: string): Promise<MaintenanceTask[]> {
        return await this.maintenanceTaskRepository.find({
            where: { damageReportId },
            relations: ['room', 'assignedToUser'],
            order: { createdAt: 'DESC' }
        });
    }

    /**
     * Create a new maintenance task
     */
    async createMaintenanceTask(createDto: CreateMaintenanceTaskDto): Promise<MaintenanceTask> {
        if (!createDto.hotelId) {
            throw new Error('Hotel ID is required');
        }
        const room = await this.roomRepository.findOne({ where: { id: createDto.roomId } });
        if (!room) {
            throw new Error('Room not found');
        }
        createDto.previousRoomStatus = room.status;
        return await this.create(createDto);
    }

    /**
     * Update an existing maintenance task
     */
    async updateMaintenanceTask(id: string, updateDto: UpdateMaintenanceTaskDto): Promise<MaintenanceTask> {
        return await this.update(id, updateDto);
    }

    /**
     * Assign task to a user
     */
    async assignTask(id: string, assignedToUserId: string): Promise<MaintenanceTask> {
        return await this.update(id, {
            assignedToUserId,
            status: 'assigned'
        });
    }

    /**
     * Mark task as completed
     */
    async completeTask(id: string, actualCost?: number, notes?: string): Promise<MaintenanceTask> {
        return await this.update(id, {
            status: 'completed',
            completedAt: new Date(),
            actualCost,
            notes
        });
    }

    /**
     * Get maintenance statistics for a hotel
     */
    async getStatistics(hotelId: string) {
        const tasks = await this.findByHotel(hotelId);

        return {
            total: tasks.length,
            pending: tasks.filter(t => t.status === 'pending').length,
            assigned: tasks.filter(t => t.status === 'assigned').length,
            inProgress: tasks.filter(t => t.status === 'in_progress').length,
            completed: tasks.filter(t => t.status === 'completed').length,
            cancelled: tasks.filter(t => t.status === 'cancelled').length,
            onHold: tasks.filter(t => t.status === 'on_hold').length,
            urgent: tasks.filter(t => t.priority === 'urgent' && t.status !== 'completed').length,
            high: tasks.filter(t => t.priority === 'high' && t.status !== 'completed').length,
        };
    }

    /**
     * Find maintenance tasks by criteria with pagination
     */
    async findByCriteria(criteria: MaintenanceTaskCriteriaDto) {
        const queryBuilder = this.maintenanceTaskRepository.createQueryBuilder('maintenanceTask');

        if (criteria.startDate) {
            queryBuilder.andWhere(
                "DATE((maintenanceTask.createdAt AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') >= :startDate",
                { startDate: criteria.startDate }
            );
        }

        if (criteria.endDate) {
            queryBuilder.andWhere(
                "DATE((maintenanceTask.createdAt AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') <= :endDate",
                { endDate: criteria.endDate }
            );
        }

        if (criteria.status) {
            queryBuilder.andWhere('maintenanceTask.status = :status', { status: criteria.status });
        }

        if (criteria.priority) {
            queryBuilder.andWhere('maintenanceTask.priority = :priority', { priority: criteria.priority });
        }

        const [data, total] = await queryBuilder
            .leftJoinAndSelect('maintenanceTask.room', 'room')
            .leftJoinAndSelect('maintenanceTask.assignedToUser', 'assignedToUser')
            .orderBy('maintenanceTask.createdAt', 'DESC')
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
