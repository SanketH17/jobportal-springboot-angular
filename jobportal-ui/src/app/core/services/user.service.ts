import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_BASE_URL, API_MEDIA_TYPE } from '../config/api.config';
import { AdminUserSearchResponseDto } from '../models/auth.model';
import {
  JobApplicationRequestDto,
  JobApplicationResponseDto,
  JobSeekerProfileDto,
  SavedJobResponseDto
} from '../models/job.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class UserService {
  constructor(private http: HttpClient, private authService: AuthService) {}

  // ─── Admin: User Search ────────────────────────────────────────────────────

  searchByEmail(email: string): Observable<AdminUserSearchResponseDto> {
    const headers = this.buildAuthHeaders(false);
    const params = new HttpParams().set('email', email);
    return this.http.get<AdminUserSearchResponseDto>(`${API_BASE_URL}/users/search/admin`, { headers, params });
  }

  // ─── Admin: 5.3.21 – Elevate user to employer ─────────────────────────────

  elevateToEmployer(userId: number): Observable<AdminUserSearchResponseDto> {
    const headers = this.buildAuthHeaders(false);
    return this.http.patch<AdminUserSearchResponseDto>(
      `${API_BASE_URL}/users/${userId}/role/employer/admin`,
      null,
      { headers }
    );
  }

  // ─── Admin: 5.3.22 – Assign employer to company ───────────────────────────

  assignCompany(userId: number, companyId: number): Observable<AdminUserSearchResponseDto> {
    const headers = this.buildAuthHeaders(false);
    return this.http.patch<AdminUserSearchResponseDto>(
      `${API_BASE_URL}/users/${userId}/company/${companyId}/admin`,
      null,
      { headers }
    );
  }

  // ─── Jobseeker: 5.3.24 – Get profile ──────────────────────────────────────

  getProfile(): Observable<JobSeekerProfileDto> {
    const headers = this.buildAuthHeaders(false);
    return this.http.get<JobSeekerProfileDto>(`${API_BASE_URL}/users/profile/jobseeker`, { headers });
  }

  // ─── Jobseeker: 5.3.23 – Save/update profile (multipart) ─────────────────

  saveProfile(formData: FormData): Observable<JobSeekerProfileDto> {
    const token = this.authService.getToken();
    let headers = new HttpHeaders({ Accept: API_MEDIA_TYPE });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    // Do NOT set Content-Type — browser sets multipart/form-data with boundary automatically
    return this.http.put<JobSeekerProfileDto>(`${API_BASE_URL}/users/profile/jobseeker`, formData, { headers });
  }

  // ─── Jobseeker: 5.3.25 – Get profile picture (blob) ──────────────────────

  getProfilePicture(): Observable<Blob> {
    const token = this.authService.getToken();
    let headers = new HttpHeaders({ Accept: '*/*' });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return this.http.get(`${API_BASE_URL}/users/profile/picture/jobseeker`, {
      headers,
      responseType: 'blob'
    });
  }

  // ─── Jobseeker: 5.3.26 – Get resume (blob) ────────────────────────────────

  getResume(): Observable<Blob> {
    const token = this.authService.getToken();
    let headers = new HttpHeaders({ Accept: '*/*' });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return this.http.get(`${API_BASE_URL}/users/profile/resume/jobseeker`, {
      headers,
      responseType: 'blob'
    });
  }

  // ─── Jobseeker: 5.3.27 – Save job ─────────────────────────────────────────

  saveJob(jobId: number): Observable<unknown> {
    const headers = this.buildAuthHeaders(false);
    return this.http.post(`${API_BASE_URL}/users/saved-jobs/${jobId}/jobseeker`, null, { headers });
  }

  // ─── Jobseeker: 5.3.28 – Unsave job ──────────────────────────────────────

  unsaveJob(jobId: number): Observable<string> {
    const token = this.authService.getToken();
    let headers = new HttpHeaders({ Accept: API_MEDIA_TYPE });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return this.http.delete(`${API_BASE_URL}/users/saved-jobs/${jobId}/jobseeker`, {
      headers,
      responseType: 'text'
    });
  }

  // ─── Jobseeker: 5.3.29 – Get saved jobs ───────────────────────────────────

  getSavedJobs(): Observable<SavedJobResponseDto[]> {
    const headers = this.buildAuthHeaders(false);
    return this.http.get<SavedJobResponseDto[]>(`${API_BASE_URL}/users/saved-jobs/jobseeker`, { headers });
  }

  // ─── Jobseeker: 5.3.30 – Apply for job ────────────────────────────────────

  applyForJob(payload: JobApplicationRequestDto): Observable<JobApplicationResponseDto> {
    const headers = this.buildAuthHeaders(true);
    return this.http.post<JobApplicationResponseDto>(
      `${API_BASE_URL}/users/job-applications/jobseeker`,
      payload,
      { headers }
    );
  }

  // ─── Jobseeker: 5.3.31 – Withdraw application ────────────────────────────

  withdrawApplication(jobId: number): Observable<string> {
    const token = this.authService.getToken();
    let headers = new HttpHeaders({ Accept: API_MEDIA_TYPE });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return this.http.delete(`${API_BASE_URL}/users/job-applications/${jobId}/jobseeker`, {
      headers,
      responseType: 'text'
    });
  }

  // ─── Jobseeker: 5.3.32 – Get my applications ─────────────────────────────

  getMyApplications(): Observable<JobApplicationResponseDto[]> {
    const headers = this.buildAuthHeaders(false);
    return this.http.get<JobApplicationResponseDto[]>(
      `${API_BASE_URL}/users/job-applications/jobseeker`,
      { headers }
    );
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private buildAuthHeaders(includeContentType: boolean): HttpHeaders {
    const token = this.authService.getToken();
    let headers = new HttpHeaders({ Accept: API_MEDIA_TYPE });
    if (includeContentType) {
      headers = headers.set('Content-Type', API_MEDIA_TYPE);
    }
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }
}
