import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { Product } from './product.entity';
import { CreateProductDto, UpdateProductDto } from '../../../../packages/shared/src/dto/products/product.dto';
import { IPaginationOptions } from '../common/interfaces/pagination.interface';
import { ProductPageOptionsDto, PageDto, PageMetaDto } from '../../../../packages/shared/src';

@Injectable()
export class ProductsService extends BaseService<Product> {
    constructor(
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
    ) {
        super(productRepository);
    }

    async findWithPageDto(pageOptionsDto: ProductPageOptionsDto, relations: string[] = []): Promise<PageDto<Product>> {
        const queryBuilder = this.productRepository.createQueryBuilder('product')
            .leftJoinAndSelect('product.hotel', 'hotel');

        if (relations.length > 0) {
            relations.forEach(relation => {
                if (relation !== 'hotel') { // hotel is already joined
                    queryBuilder.leftJoinAndSelect(`product.${relation}`, relation);
                }
            });
        }

        if (pageOptionsDto.code) {
            queryBuilder.andWhere({ code: ILike(`%${pageOptionsDto.code}%`) });
        }

        if (pageOptionsDto.name) {
            queryBuilder.andWhere({ name: ILike(`%${pageOptionsDto.name}%`) });
        }

        if (pageOptionsDto.type) {
            queryBuilder.andWhere({ type: pageOptionsDto.type });
        }

        if (pageOptionsDto.isStockItem !== undefined) {
            queryBuilder.andWhere({ isStockItem: pageOptionsDto.isStockItem });
        }

        if (pageOptionsDto.excludeType) {
            queryBuilder.andWhere('product.type != :excludeType', { excludeType: pageOptionsDto.excludeType });
        }

        if (pageOptionsDto.hotelId) {
            queryBuilder.andWhere({ hotelId: pageOptionsDto.hotelId });
        }

        queryBuilder
            .orderBy('product.createdAt', pageOptionsDto.order);

        if (!pageOptionsDto?.isAll) {
            queryBuilder.skip(pageOptionsDto.skip)
                .take(pageOptionsDto.take);
        }

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }

    async findByHotel(hotelId: string): Promise<Product[]> {
        return await this.productRepository.find({
            where: { hotelId },
            relations: ['hotel']
        });
    }

    async findByType(type: string): Promise<Product[]> {
        return await this.productRepository.find({
            where: { type },
            relations: ['hotel']
        });
    }

    async findByCode(code: string): Promise<Product | null> {
        return await this.productRepository.findOne({
            where: { code },
            relations: ['hotel']
        });
    }

    async findWithFilters(query: IPaginationOptions & { type?: string; excludeType?: string; hotelId?: string; }) {
        const { page = 1, limit = 100, sortBy = 'createdAt', sortOrder = 'DESC', type, excludeType, hotelId } = query;

        const queryBuilder = this.productRepository.createQueryBuilder('product')
            .leftJoinAndSelect('product.hotel', 'hotel');

        if (hotelId) {
            queryBuilder.andWhere('product.hotelId = :hotelId', { hotelId });
        }

        if (type) {
            queryBuilder.andWhere('product.type = :type', { type });
        }

        if (excludeType) {
            queryBuilder.andWhere('product.type != :excludeType', { excludeType });
        }

        // Pagination
        const skip = (Number(page) - 1) * Number(limit);
        queryBuilder.orderBy(`product.${sortBy}`, sortOrder as 'ASC' | 'DESC')
            .skip(skip)
            .take(Number(limit));

        const [data, total] = await queryBuilder.getManyAndCount();

        return {
            data,
            total,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil(total / Number(limit)),
        };
    }

    async createProduct(createProductDto: CreateProductDto): Promise<Product> {
        // Auto-generate code ถ้าไม่ได้ระบุ
        if (!createProductDto.code) {
            createProductDto.code = await this.generateProductCode(createProductDto.type, createProductDto.hotelId);
        } else {
            // ถ้าระบุ code มาเอง ต้องตรวจสอบว่าซ้ำไหม
            const existingProduct = await this.productRepository.findOne({
                where: { code: createProductDto.code }
            });

            if (existingProduct) {
                throw new ConflictException(`รหัสสินค้า "${createProductDto.code}" มีอยู่ในระบบแล้ว`);
            }
        }

        return await this.create(createProductDto);
    }

    async updateProduct(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
        // ถ้ามีการเปลี่ยนรหัสสินค้า ต้องตรวจสอบว่าซ้ำกับสินค้าอื่นไหม
        if (updateProductDto.code) {
            const existingProduct = await this.productRepository.findOne({
                where: { code: updateProductDto.code }
            });

            if (existingProduct && existingProduct.id !== id) {
                throw new ConflictException(`รหัสสินค้า "${updateProductDto.code}" มีอยู่ในระบบแล้ว`);
            }
        }

        return await this.update(id, updateProductDto);
    }

    /**
     * Generate product code based on type and running number
     * Format: {PREFIX}-{NUMBER}
     * Example: FOOD-001, BEV-002, SVC-003, SUP-004
     */
    private async generateProductCode(type: string, hotelId: string): Promise<string> {
        // Map type to prefix
        const prefixMap: Record<string, string> = {
            'Food': 'FOOD',
            'Beverage': 'BEV',
            'Service': 'SVC',
            'Supplies': 'SUP',
            'Damage': 'DMG'
        };

        const prefix = prefixMap[type] || 'PROD';

        // หา running number สูงสุดของ type นี้
        const lastProduct = await this.productRepository
            .createQueryBuilder('product')
            .where('product.hotelId = :hotelId', { hotelId })
            .andWhere('product.code LIKE :pattern', { pattern: `${prefix}-%` })
            .orderBy('product.code', 'DESC')
            .getOne();

        let nextNumber = 1;
        if (lastProduct) {
            // Extract number from code (e.g., "FOOD-042" -> 42)
            const match = lastProduct.code.match(/-(\d+)$/);
            if (match) {
                nextNumber = parseInt(match[1], 10) + 1;
            }
        }

        // Format: PREFIX-001 (zero-padded to 3 digits)
        return `${prefix}-${nextNumber.toString().padStart(3, '0')}`;
    }
}