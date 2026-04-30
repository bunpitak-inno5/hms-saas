import { SetMetadata } from '@nestjs/common';
import { Role } from '../../../../../packages/shared/src/enums/roles.enum';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
