import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    UseGuards,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto, UpdateRoleDto } from '../../../../packages/shared/src/dto/roles/role.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role as RoleEnum } from '../../../../packages/shared/src/enums/roles.enum';

@Controller('roles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RolesController {
    constructor(private readonly rolesService: RolesService) { }

    @Post()
    @Roles(RoleEnum.ADMIN)
    @HttpCode(HttpStatus.CREATED)
    create(@Body() createRoleDto: CreateRoleDto) {
        return this.rolesService.create(createRoleDto);
    }

    @Get()
    @Roles(RoleEnum.ADMIN, RoleEnum.MANAGER)
    findAll() {
        return this.rolesService.findAll();
    }

    @Get(':id')
    @Roles(RoleEnum.ADMIN, RoleEnum.MANAGER)
    findOne(@Param('id') id: string) {
        return this.rolesService.findOne(id);
    }

    @Patch(':id')
    @Roles(RoleEnum.ADMIN)
    update(@Param('id') id: string, @Body() updateRoleDto: UpdateRoleDto) {
        return this.rolesService.update(id, updateRoleDto);
    }

    @Delete(':id')
    @Roles(RoleEnum.ADMIN)
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(@Param('id') id: string) {
        await this.rolesService.remove(id);
    }

    @Get('count/total')
    @Roles(RoleEnum.ADMIN, RoleEnum.MANAGER)
    count() {
        return this.rolesService.count();
    }
}
