import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Product } from '../products/product.entity';
import { Room } from '../rooms/room.entity';
import { Checkin } from '../checkins/checkin.entity';
import { StockMovementsModule } from '../stock-movements/stock-movements.module';
import { AuditLogModule } from '../common/audit-log.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Order, OrderItem, Product, Room, Checkin]),
        StockMovementsModule,
        AuditLogModule,
    ],
    controllers: [OrdersController],
    providers: [OrdersService],
    exports: [OrdersService]
})
export class OrdersModule { }
