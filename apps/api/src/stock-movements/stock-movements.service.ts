import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { BaseService } from '../common/services/base.service';
import { StockMovement } from './stock-movement.entity';
import { Product } from '../products/product.entity';
import { AuditLog } from '../audit-logs/audit-log.entity';
import { Feature } from '../../../../packages/shared/src/enums/feature.enum';
import { PageOptionsDto, PageDto, PageMetaDto, StockMovementType, StockMovementReason, StockMovementPageOptionsDto } from '../../../../packages/shared/src';

@Injectable()
export class StockMovementsService extends BaseService<StockMovement> {
    constructor(
        @InjectRepository(StockMovement) private stockMovementRepo: Repository<StockMovement>,
        @InjectRepository(Product) private productRepo: Repository<Product>,
        private dataSource: DataSource,
    ) {
        super(stockMovementRepo);
    }

    async getStockMovements(hotelId: string, pageOptionsDto: StockMovementPageOptionsDto): Promise<PageDto<StockMovement>> {
        const queryBuilder = this.stockMovementRepo.createQueryBuilder('movement');

        queryBuilder
            .leftJoinAndSelect('movement.createdBy', 'createdBy')
            .withDeleted()
            .leftJoinAndSelect('movement.product', 'product')
            .where('movement.hotelId = :hotelId', { hotelId });

        if (pageOptionsDto.productId) {
            queryBuilder.andWhere('movement.productId = :productId', { productId: pageOptionsDto.productId });
        }

        if (pageOptionsDto.type) {
            queryBuilder.andWhere('movement.type = :type', { type: pageOptionsDto.type });
        }

        if (pageOptionsDto.reason) {
            queryBuilder.andWhere('movement.reason = :reason', { reason: pageOptionsDto.reason });
        }

        if (pageOptionsDto.startDate && pageOptionsDto.endDate) {
            queryBuilder.andWhere(
                "DATE((movement.createdAt AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') BETWEEN :startDate AND :endDate",
                {
                    startDate: pageOptionsDto.startDate,
                    endDate: pageOptionsDto.endDate
                }
            );
        }

        queryBuilder
            .orderBy('movement.createdAt', pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }


    /**
     * สร้างรายการเคลื่อนไหวสต็อกและอัปเดตจำนวนใน Product
     * รองรับการทำงานแบบ Transaction
     */
    async createMovement(
        hotelId: string,
        data: {
            productId: string;
            type: StockMovementType;
            reason: StockMovementReason;
            quantity: number;
            referenceId?: string;
            referenceType?: string;
            notes?: string;
            unitCost?: number;
            createdById?: string;
        },
        manager?: EntityManager // Optional: สำหรับใช้ใน Transaction ภายนอก
    ): Promise<StockMovement> {
        const execute = async (em: EntityManager) => {
            const productRepo = em.getRepository(Product);
            const movementRepo = em.getRepository(StockMovement);

            const product = await productRepo.findOne({ where: { id: data.productId, hotelId } });
            if (!product) throw new NotFoundException(`Product ${data.productId} not found`);


            const currentStock = product.stockQuantity || 0;
            let newStock = currentStock;
            const quantity = Math.abs(data.quantity);

            if (data.type === StockMovementType.IN) {
                newStock += quantity;
            } else if (data.type === StockMovementType.OUT) {
                newStock -= quantity;
            } else if (data.type === StockMovementType.ADJUST) {
                newStock += data.quantity;
            }

            // Update Product Stock
            if (product.isStockItem) {
                await productRepo.update(product.id, { stockQuantity: newStock });
            }

            // Create Movement Log
            const movement = movementRepo.create({
                hotelId,
                productId: data.productId,
                type: data.type,
                reason: data.reason,
                quantity: Math.abs(data.quantity),
                balanceBefore: currentStock,
                balanceAfter: newStock,
                referenceId: data.referenceId,
                referenceType: data.referenceType,
                notes: data.notes,
                unitCost: data.unitCost,
                createdById: data.createdById,
                createdAt: new Date()
            });

            const savedMovement = await movementRepo.save(movement);

            // Create Audit Log
            const auditLogRepo = em.getRepository(AuditLog);
            await auditLogRepo.save(auditLogRepo.create({
                createdBy: data.createdById || 'SYSTEM',
                type: 'create',
                feature: Feature.INVENTORY,
                details: {
                    stockMovementId: savedMovement.id,
                    productId: data.productId,
                    type: data.type,
                    reason: data.reason,
                    quantity: Math.abs(data.quantity),
                    balanceBefore: currentStock,
                    balanceAfter: newStock,
                    notes: data.notes,
                    unitCost: data.unitCost,
                    hotelId // Include hotelId in details since it's not a column in AuditLog
                }
            }));

            return savedMovement;
        };

        if (manager) {
            return execute(manager);
        } else {
            return this.dataSource.transaction(execute);
        }
    }

    async getProductHistory(hotelId: string, productId: string, pageOptionsDto: PageOptionsDto): Promise<PageDto<StockMovement>> {
        const queryBuilder = this.stockMovementRepo.createQueryBuilder('movement');

        queryBuilder
            .leftJoinAndSelect('movement.createdBy', 'createdBy')
            .leftJoinAndSelect('movement.product', 'product')
            .withDeleted()
            .where('movement.hotelId = :hotelId', { hotelId })
            .andWhere('movement.productId = :productId', { productId })
            .orderBy('movement.createdAt', pageOptionsDto.order)
            .skip(pageOptionsDto.skip)
            .take(pageOptionsDto.take);

        const itemCount = await queryBuilder.getCount();
        const { entities } = await queryBuilder.getRawAndEntities();

        const pageMetaDto = new PageMetaDto({ itemCount, pageOptionsDto });

        return new PageDto(entities, pageMetaDto);
    }

    async findByReference(hotelId: string, referenceId: string, referenceType: string): Promise<StockMovement[]> {
        return this.stockMovementRepo.find({
            where: {
                hotelId,
                referenceId,
                referenceType
            },
            relations: ['product'],
            withDeleted: true,
            order: {
                createdAt: 'DESC'
            }
        });
    }
}
