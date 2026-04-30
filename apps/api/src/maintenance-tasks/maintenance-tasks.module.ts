import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaintenanceTasksService } from './maintenance-tasks.service';
import { MaintenanceTasksController } from './maintenance-tasks.controller';
import { MaintenanceTask } from './maintenance-task.entity';
import { Room } from 'src/rooms/room.entity';
import { AuditLogModule } from '../common/audit-log.module';
import { AuditLogService } from '../audit-logs/audit-log.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([MaintenanceTask, Room]),
        AuditLogModule,
    ],
    controllers: [MaintenanceTasksController],
    providers: [MaintenanceTasksService],
    exports: [MaintenanceTasksService],
})
export class MaintenanceTasksModule { }
