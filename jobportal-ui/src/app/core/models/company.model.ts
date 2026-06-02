export interface CompanyJobSummary {
  id: number;
  title: string;
  companyId?: number;
  companyName?: string;
  companyLogo?: string;
  location?: string;
  workType?: string;
  jobType?: string;
  category?: string;
  experienceLevel?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: string;
  description?: string;
  requirements?: string;
  benefits?: string;
  postedDate?: string;
  applicationDeadline?: string;
  applicationsCount?: number;
  featured?: boolean;
  urgent?: boolean;
  remote?: boolean;
  status?: string;
}

export interface CompanyPublicDto {
  id: number;
  name: string;
  jobs: CompanyJobSummary[];
}

export interface CompanyAdminDto {
  id: number;
  name: string;
  logo?: string;
  industry?: string;
  size?: string;
  rating?: number | null;
  locations?: string;
  founded?: number | null;
  description?: string;
  employees?: number | null;
  website?: string;
}

export interface CompanyAdminRequestDto {
  name: string;
  logo?: string;
  industry?: string;
  size?: string;
  rating?: number | null;
  locations?: string;
  founded?: number | null;
  description?: string;
  employees?: number | null;
  website?: string;
}
