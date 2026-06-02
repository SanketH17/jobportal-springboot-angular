export type JobStatus = 'ACTIVE' | 'CLOSED' | 'DRAFT' | string;

export const EMPLOYER_JOB_STATUS_OPTIONS = ['ACTIVE', 'CLOSED', 'DRAFT'] as const;
export type EmployerJobStatus = (typeof EMPLOYER_JOB_STATUS_OPTIONS)[number];

export interface JobStatusUpdateRequestDto {
  status: EmployerJobStatus;
}

export interface JobStatusUpdateResponseDto {
  id: number;
  status: EmployerJobStatus;
}

export type JobApplicationStatus =
  | 'PENDING'
  | 'IN_REVIEW'
  | 'INTERVIEW'
  | 'HIRED'
  | 'REJECTED'
  | 'APPLIED'
  | string;

export const APPLICATION_STATUS_OPTIONS = [
  'PENDING',
  'IN_REVIEW',
  'INTERVIEW',
  'HIRED',
  'REJECTED'
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUS_OPTIONS)[number];

export interface EmployerApplicantProfile {
  jobTitle?: string;
  location?: string;
  experienceLevel?: string;
  professionalBio?: string;
  portfolioWebsite?: string;
  profilePicture?: string | number[];
  profilePictureType?: string;
  resume?: string | number[];
  resumeType?: string;
}

export interface EmployerJobApplicationDto {
  id: number;
  userName?: string;
  userEmail?: string;
  userMobileNumber?: string;
  status?: JobApplicationStatus;
  appliedAt?: string;
  userProfile?: EmployerApplicantProfile;
}

export interface UpdateApplicationRequestDto {
  applicationId: number;
  status: ApplicationStatus;
  notes?: string;
}

export interface UpdateApplicationResponseDto {
  message: string;
}

export interface EmployerJobSummary {
  id: number;
  title: string;
  status: JobStatus;
  location?: string;
  jobType?: string;
  workType?: string;
  category?: string;
  experienceLevel?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: string;
  applicationsCount?: number;
  postedDate?: string;
  companyId?: number;
  companyName?: string;
  companyLogo?: string;
}

export interface JobCreateRequestDto {
  title: string;
  description: string;
  location: string;
  jobType: string;
  workType: string;
  category: string;
  experienceLevel: string;
  salaryMin: number;
  salaryMax: number;
  salaryCurrency: string;
  salaryPeriod: string;
  requirements?: string | null;
  benefits?: string | null;
  applicationDeadline?: string | null;
  remote: boolean;
  featured: boolean;
  urgent: boolean;
  status?: JobStatus;
  companyId?: number;
}

export interface JobCreateResponseDto {
  id: number;
  title: string;
  status: JobStatus;
}

// ─── Job Seeker Profile ───────────────────────────────────────────────────────

export interface JobSeekerProfileDto {
  id?: number;
  userId?: number;
  jobTitle?: string;
  location?: string;
  experienceLevel?: string;
  professionalBio?: string;
  portfolioWebsite?: string;
  profilePictureName?: string;
  resumeName?: string;
}

export interface JobSeekerProfileUpdateDto {
  jobTitle: string;
  location: string;
  experienceLevel: string;
  professionalBio: string;
  portfolioWebsite?: string | null;
}

// ─── Saved Jobs ──────────────────────────────────────────────────────────────
// The API returns job fields flat at the root level (no nested "job" property).
export interface SavedJobResponseDto extends EmployerJobSummary {
  savedAt?: string;
}

// ─── Job Applications ────────────────────────────────────────────────────────

export interface JobApplicationRequestDto {
  jobId: number;
  coverLetter?: string;
}

export interface JobApplicationResponseDto {
  id: number;
  status: JobApplicationStatus;
  appliedAt?: string;
  coverLetter?: string;
  job: EmployerJobSummary;
}

// ─── Admin elevate/assign response ───────────────────────────────────────────

export interface ElevateToEmployerResponseDto {
  userId: number;
  role: string;
}

export interface AssignCompanyResponseDto {
  userId: number;
  companyId: number;
  companyName: string;
}
