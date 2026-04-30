export interface AuthenticatedUser {
  id: string; // user.id (from sub or user entity)
  email: string;
  roleId: string;
  hotelId?: string;
}

/**
 * Shape of Nest request object after JwtAuthGuard has validated token.
 * Extend if middleware attaches tenantId, permissions, etc.
 */
export interface AuthenticatedRequest {
  user: AuthenticatedUser;
  hotelId?: string; // convenience copy if middleware sets directly
}
