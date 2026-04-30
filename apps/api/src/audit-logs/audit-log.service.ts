import { AuditLogPageOptionsDto, AuditLogResponseDto, PageDto, PageMetaDto } from '../../../../packages/shared/src';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './audit-log.entity';
import { User } from 'src/users/user.entity';


export type AuditLogType = 'create' | 'update' | 'delete';

@Injectable()
export class AuditLogService {
    constructor(
        @InjectRepository(AuditLog)
        private readonly auditLogRepository: Repository<AuditLog>,
    ) { }

    async logAction(params: {
        createdBy: string;
        type: AuditLogType;
        details?: Record<string, any>;
        feature: string;
    }): Promise<AuditLog> {
        const log = this.auditLogRepository.create({
            createdBy: params.createdBy,
            type: params.type,
            details: params.details,
            feature: params.feature,
        });
        return this.auditLogRepository.save(log);
    }

    async findWithPagination(pageOptionsDto: AuditLogPageOptionsDto): Promise<PageDto<AuditLogResponseDto>> {
        const queryBuilder = this.auditLogRepository.createQueryBuilder('audit_log')
            .leftJoinAndSelect('audit_log.createdBy', 'createdBy');

        // Date filters
        if (pageOptionsDto.startDate && pageOptionsDto.endDate) {
            queryBuilder.andWhere(
                "DATE((audit_log.createdAt AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') BETWEEN :startDate AND :endDate",
                {
                    startDate: pageOptionsDto.startDate,
                    endDate: pageOptionsDto.endDate,
                }
            );
        }

        // Type filter
        if (pageOptionsDto.type) {
            queryBuilder.andWhere('audit_log.type = :type', { type: pageOptionsDto.type });
        }

        // Feature filter
        if (pageOptionsDto.feature) {
            queryBuilder.andWhere('audit_log.feature = :feature', { feature: pageOptionsDto.feature });
        }

        // User filter
        if (pageOptionsDto.userId) {
            queryBuilder.andWhere('createdBy.id = :userId', { userId: pageOptionsDto.userId });
        }

        // Search filter
        if (pageOptionsDto.q) {
            queryBuilder.andWhere('(audit_log.createdBy ILIKE :q OR audit_log.feature ILIKE :q)', {
                q: `%${pageOptionsDto.q}%`
            });
        }

        queryBuilder
            .orderBy('audit_log.createdAt', pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities, raw } = await queryBuilder.getRawAndEntities();

        // Map entities to replace createdBy ID with username and convert createdAt to local time
        const mappedEntities = entities.map((entity, index) => {
            const createdAt = entity.createdAt instanceof Date
                ? entity.createdAt
                : new Date(entity.createdAt);

            return {
                ...entity,
                createdBy: raw[index]?.createdBy_name || null,
                createdAt: new Date(createdAt.getTime() - (createdAt.getTimezoneOffset() * 60000))
            };
        });

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(mappedEntities, pageMetaDto);
    }
}
