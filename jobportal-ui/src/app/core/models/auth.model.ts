export interface LoginRequestDto {
  username: string;
  password: string;
}

export interface AuthUserDto {
  userId: number;
  name: string;
  email: string;
  role: string;
}

export interface LoginResponseDto {
  message: string;
  user: AuthUserDto | null;
  jwtToken: string | null;
}

export interface RegisterRequestDto {
  name: string;
  email: string;
  mobileNumber: string;
  password: string;
}

export interface AdminUserSearchResponseDto {
  userId: number;
  name: string;
  email: string;
  role: string;
  mobileNumber?: string;
  companyId?: number;
  companyName?: string;
  createdAt?: string;
}
