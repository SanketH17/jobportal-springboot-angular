export type ContactUserType = 'Job Seeker' | 'Employer' | 'Other';

export type ContactStatus = 'NEW' | 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | string;

export interface ContactRequestDto {
  name: string;
  email: string;
  subject: string;
  message: string;
  userType: ContactUserType;
}

export interface ContactAdminMessage {
  id: number;
  name: string;
  status: ContactStatus;
  email?: string;
  userType?: string;
  subject?: string;
  message?: string;
  createdAt?: string;
}

export interface ContactPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface ContactQueryParams {
  pageNumber: number;
  pageSize: number;
  sortBy: string;
  sortDir: 'asc' | 'desc';
}
