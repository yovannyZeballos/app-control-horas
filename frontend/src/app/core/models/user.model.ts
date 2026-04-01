export type UserRole = 'administrator' | 'user';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  admin_id?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}
