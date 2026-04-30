import { Repository } from 'typeorm';
import { IPaginationOptions, IPaginationResult } from '../interfaces/pagination.interface';
import { PageOptionsDto, PageDto, PageMetaDto } from '../../../../../packages/shared/src';
import { User } from 'src/users/user.entity';

export abstract class BaseService<T> {
    constructor(protected readonly repository: Repository<T>) { }

    async findWithPageDto(pageOptionsDto: PageOptionsDto, relations: string[] = []): Promise<PageDto<T>> {
        const queryBuilder = this.repository.createQueryBuilder('entity')
            .leftJoinAndMapMany('entity.createdByUser', User, 'user', 'user.id = entity.createdBy');

        if (relations.length > 0) {
            relations.forEach(relation => {
                queryBuilder.leftJoinAndSelect(`entity.${relation}`, relation);
            });
        }

        queryBuilder
            .orderBy(`entity.${pageOptionsDto.orderBy || 'createdAt'}`, pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }

    async findAll(options: IPaginationOptions = {}): Promise<IPaginationResult<T>> {
        const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC' } = options;
        const skip = (page - 1) * limit;

        const [data, total] = await this.repository.findAndCount({
            skip,
            take: limit,
            order: { [sortBy]: sortOrder } as any,
            relations: options.relations || [],
        });

        return {
            data,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }

    async findOne(id: string): Promise<T> {
        const entity = await this.repository.findOne({ where: { id } } as any);
        if (!entity) {
            throw new Error(`Entity with id ${id} not found`);
        }
        return entity;
    }

    async create(createDto: any): Promise<T> {
        const entity = this.repository.create(createDto);
        return await this.repository.save(entity) as T;
    }

    async update(id: string, updateDto: any): Promise<T> {
        await this.repository.update(id, updateDto);
        return await this.findOne(id);
    }

    async remove(id: string): Promise<void> {
        const result = await this.repository.softDelete(id);
        if (result.affected === 0) {
            throw new Error(`Entity with id ${id} not found`);
        }
    }
}