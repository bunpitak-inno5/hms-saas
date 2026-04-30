import { join } from 'path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { HotelsModule } from './hotels/hotels.module';
import { RoomsModule } from './rooms/rooms.module';
import { GuestsModule } from './guests/guests.module';
import { ReservationsModule } from './reservations/reservations.module';
import { RoomTypesModule } from './room-types/room-types.module';
import { ProductsModule } from './products/products.module';
import { HousekeepingModule } from './housekeeping/housekeeping.module';
import { RoomInspectionsModule } from './room-inspections/room-inspections.module';
import { DamageItemsMasterModule } from './damage-items-master/damage-items-master.module';
import { AmenitiesMasterModule } from './amenities-master/amenities-master.module';
import { CheckinsModule } from './checkins/checkins.module';
import { MaintenanceTasksModule } from './maintenance-tasks/maintenance-tasks.module';
import { CheckoutsModule } from './checkouts/checkouts.module';
import { BillingsModule } from './billings/billings.module';
import { RoomTransfersModule } from './room-transfers/room-transfers.module';
import { ExtraChargesModule } from './extra-charges/extra-charges.module';
import { OrdersModule } from './orders/orders.module';
import { StockMovementsModule } from './stock-movements/stock-movements.module';
import { VendorsModule } from './vendors/vendors.module';
import { TransactionsModule } from './transactions/transactions.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { ReportsModule } from './reports/reports.module';
import { AddressModule } from './address/address.module';
import { LprModule } from './lpr/lpr.module';
import { CameraModule } from './camera/camera.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            // Resolve from this file so .env loads even when process.cwd() is the monorepo root
            envFilePath: [join(__dirname, '..', '.env'), '.env'],
        }),
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                type: 'postgres',
                host: configService.get('DB_HOST'),
                port: +configService.get('DB_PORT'),
                username: configService.get('DB_USERNAME'),
                password: configService.get('DB_PASSWORD'),
                database: configService.get('DB_NAME'),
                entities: [__dirname + '/**/*.entity{.ts,.js}'],
                synchronize: true, // Only for development
            }),
            inject: [ConfigService],
        }),
        AuthModule,
        RolesModule,
        UsersModule,
        HotelsModule,
        RoomsModule,
        GuestsModule,
        ReservationsModule,
        RoomTypesModule,
        ProductsModule,
        HousekeepingModule,
        RoomInspectionsModule,
        DamageItemsMasterModule,
        AmenitiesMasterModule,
        CheckinsModule,
        MaintenanceTasksModule,
        CheckoutsModule,
        BillingsModule,
        RoomTransfersModule,
        ExtraChargesModule,
        OrdersModule,
        StockMovementsModule,
        VendorsModule,
        TransactionsModule,
        AuditLogsModule,
        ReportsModule,
        AddressModule,
        LprModule,
        CameraModule,
    ],
    controllers: [AppController],
    providers: [],
})
export class AppModule { }
