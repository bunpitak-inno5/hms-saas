import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Role } from './role.entity';
import { CreateRoleDto, UpdateRoleDto } from '../../../../packages/shared/src/dto/roles/role.dto';

@Injectable()
export class RolesService {
    constructor(
        @InjectRepository(Role)
        private readonly rolesRepository: Repository<Role>,
        private readonly dataSource: DataSource,
    ) { }

    async create(createRoleDto: CreateRoleDto): Promise<Role> {
        // Check if role with same code already exists
        const existingRoleByCode = await this.rolesRepository.findOne({
            where: { code: createRoleDto.code }
        });

        if (existingRoleByCode) {
            throw new ConflictException(`รหัสบทบาท "${createRoleDto.code}" มีอยู่ในระบบแล้ว`);
        }

        // Check if role with same name already exists
        const existingRoleByName = await this.rolesRepository.findOne({
            where: { name: createRoleDto.name }
        });

        if (existingRoleByName) {
            throw new ConflictException(`ชื่อบทบาท "${createRoleDto.name}" มีอยู่ในระบบแล้ว`);
        }

        const role = this.rolesRepository.create(createRoleDto);
        return await this.rolesRepository.save(role);
    }

    async findAll(): Promise<Role[]> {
        return await this.rolesRepository.find({
            order: { code: 'ASC' }
        });
    }

    async findOne(id: string): Promise<Role> {
        const role = await this.rolesRepository.findOne({
            where: { id },
            relations: ['users']
        });

        if (!role) {
            throw new NotFoundException(`ไม่พบบทบาทที่มี ID: ${id}`);
        }

        return role;
    }

    async findByCode(code: string): Promise<Role | null> {
        return await this.rolesRepository.findOne({
            where: { code }
        });
    }

    async findByName(name: string): Promise<Role | null> {
        return await this.rolesRepository.findOne({
            where: { name }
        });
    }

    async update(id: string, updateRoleDto: UpdateRoleDto): Promise<Role> {
        const role = await this.findOne(id);

        // Check if new code conflicts with existing role
        if (updateRoleDto.code && updateRoleDto.code !== role.code) {
            const existingRole = await this.rolesRepository.findOne({
                where: { code: updateRoleDto.code }
            });

            if (existingRole) {
                throw new ConflictException(`รหัสบทบาท "${updateRoleDto.code}" มีอยู่ในระบบแล้ว`);
            }
        }

        // Check if new name conflicts with existing role
        if (updateRoleDto.name && updateRoleDto.name !== role.name) {
            const existingRole = await this.rolesRepository.findOne({
                where: { name: updateRoleDto.name }
            });

            if (existingRole) {
                throw new ConflictException(`ชื่อบทบาท "${updateRoleDto.name}" มีอยู่ในระบบแล้ว`);
            }
        }

        Object.assign(role, updateRoleDto);
        return await this.rolesRepository.save(role);
    }

    async remove(id: string): Promise<void> {
        const role = await this.rolesRepository.findOne({
            where: { id }
        });

        if (!role) {
            throw new NotFoundException(`ไม่พบบทบาทที่มี ID: ${id}`);
        }

        // Check if role is assigned to any users
        const usersCount = await this.dataSource
            .getRepository('User')
            .count({ where: { roleId: id } });

        if (usersCount > 0) {
            throw new ConflictException(
                `ไม่สามารถลบบทบาทนี้ได้ เนื่องจากมีผู้ใช้ ${usersCount} คนที่ใช้บทบาทนี้อยู่`
            );
        }

        await this.rolesRepository.remove(role);
    }

    async count(): Promise<number> {
        return await this.rolesRepository.count();
    }
}
