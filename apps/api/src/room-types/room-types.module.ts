import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomTypesService } from './room-types.service';
import { RoomTypesController } from './room-types.controller';
import { RoomType } from './room-type.entity';
import { AuditLogModule } from '../common/audit-log.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([RoomType]),
        AuditLogModule,
    ],
    controllers: [RoomTypesController],
    providers: [RoomTypesService],
    exports: [RoomTypesService],
})
export class RoomTypesModule { }