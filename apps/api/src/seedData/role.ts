import { CreateRoleDto, RoleResponseDto } from "../../../../packages/shared/src/dto/roles/role.dto";
import { Role } from "../../../../packages/shared/src/enums/roles.enum";
// import { v4 as uuidv4 } from 'uuid';

export const rolesSeedData: CreateRoleDto[] = [
    {
        code: Role.ADMIN,
        name: 'admin',
        description: 'ผู้ดูแลระบบ - มีสิทธิ์ทั้งหมดในการจัดการระบบ',
    },
    {
        code: Role.MANAGER,
        name: 'manager',
        description: 'ผู้จัดการ - มีสิทธิ์ในการจัดการโรงแรมและการจอง',
    },
    {
        code: Role.HOUSEKEEPER,
        name: 'housekeeper',
        description: 'แม่บ้าน - มีสิทธิ์ในการจัดการห้องพักและสถานะห้อง',
    },
    {
        code: Role.RECEPTIONIST,
        name: 'receptionist',
        description: 'พนักงานต้อนรับ - มีสิทธิ์ในการจัดการการเช็คอินและเช็คเอาท์',
    },
    {
        code: Role.MAINTENANCE,
        name: 'maintenance',
        description: 'ช่างซ่อมบำรุง - มีสิทธิ์ในการจัดการงานซ่อมบำรุง',
    }
];