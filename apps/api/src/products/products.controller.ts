import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    UseGuards,
} from '@nestjs/common';
import { Req } from '@nestjs/common';
import { ProductsService } from './products.service';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { Feature } from './../../../../packages/shared/src/enums/feature.enum';
import { CreateProductDto, UpdateProductDto, ProductPageOptionsDto } from '../../../../packages/shared/src';
import { JwtAuthGuard } from 'src/auth/guards';

@Controller('products')
@UseGuards(JwtAuthGuard)
export class ProductsController {
    constructor(
        private readonly productsService: ProductsService,
        private readonly auditLogService: AuditLogService
    ) { }


    @Post()
    async create(@Body() createProductDto: CreateProductDto, @Req() req: any) {
        const userId = req.user?.id || 'unknown-user';
        const result = await this.productsService.createProduct(createProductDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'create',
            feature: Feature.PRODUCT,
            details: { productData: createProductDto }
        });
        return result;
    }

    @Get()
    findAll(@Query() pageOptionsDto: ProductPageOptionsDto) {
        return this.productsService.findWithPageDto(pageOptionsDto);
    }



    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.productsService.findOne(id);
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() updateProductDto: UpdateProductDto, @Req() req: any) {
        const userId = req.user?.id || 'unknown-user';
        const result = await this.productsService.updateProduct(id, updateProductDto);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'update',
            feature: Feature.PRODUCT,
            details: { productId: id, updatedData: updateProductDto }
        });
        return result;
    }

    @Delete(':id')
    async remove(@Param('id') id: string, @Req() req: any) {
        const userId = req.user?.id || 'unknown-user';
        const result = await this.productsService.remove(id);
        await this.auditLogService.logAction({
            createdBy: userId,
            type: 'delete',
            feature: Feature.PRODUCT,
            details: { productId: id }
        });
        return result;
    }
}