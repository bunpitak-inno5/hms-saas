// User & Auth Types
export interface User {
  id: string;
  email: string;
  name: string;
  roleId: string;
  roleCode?: string; // เพิ่ม role code สำหรับกรองเมนู
  hotelId: string;
  phone?: string;
  externalUserId?: string | null;
  externalTenantId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}


export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface RefreshTokenResponse {
  accessToken: string;
}
