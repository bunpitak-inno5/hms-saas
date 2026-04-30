import type { FC, ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { UserRole } from '@hms/shared';
import authService from '@/features/auth/Services/authService';

interface RoleGuardProps {
  children: ReactNode;
  roles: UserRole[];
  fallback?: ReactNode;
}

const RoleGuard: FC<RoleGuardProps> = observer(({ children, roles, fallback = null }) => {
  if (!authService.hasAnyRole(roles)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
});

export default RoleGuard;
