import { UserStatus } from "../../../../packages/shared/src/enums/auth.enum";
import { CreateUserDto } from "../../../../packages/shared/src/dto/users/user.dto";

export const userSeedData: (CreateUserDto & { confirmPassword: string; })[] = [
    {
        name: 'Admin User',
        email: 'admin@example.com',
        phone: '123-456-7890',
        status: UserStatus.ACTIVE,
        password: 'Admin@123',
        confirmPassword: 'Admin@123'
    }
];