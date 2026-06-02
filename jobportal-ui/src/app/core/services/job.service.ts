import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_BASE_URL, API_MEDIA_TYPE } from '../config/api.config';
import {
  EmployerJobApplicationDto,
  EmployerJobStatus,
  EmployerJobSummary,
  JobCreateRequestDto,
  JobCreateResponseDto,
  JobStatusUpdateRequestDto,
  JobStatusUpdateResponseDto,
  UpdateApplicationRequestDto
} from '../models/job.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class JobService {
  constructor(private http: HttpClient, private authService: AuthService) {}

  getEmployerJobs(): Observable<EmployerJobSummary[]> {
    const headers = this.buildAuthHeaders(false);
    return this.http.get<EmployerJobSummary[]>(`${API_BASE_URL}/jobs/employer`, { headers });
  }

  createJob(payload: JobCreateRequestDto): Observable<JobCreateResponseDto> {
    const headers = this.buildAuthHeaders(true);
    return this.http.post<JobCreateResponseDto>(`${API_BASE_URL}/jobs/employer`, payload, { headers });
  }

  updateStatus(jobId: number, status: EmployerJobStatus): Observable<JobStatusUpdateResponseDto> {
    const headers = this.buildAuthHeaders(true);
    const payload: JobStatusUpdateRequestDto = { status };
    return this.http.patch<JobStatusUpdateResponseDto>(`${API_BASE_URL}/jobs/${jobId}/status/employer`, payload, {
      headers
    });
  }

  getApplications(jobId: number): Observable<EmployerJobApplicationDto[]> {
    const headers = this.buildAuthHeaders(false);
    return this.http.get<EmployerJobApplicationDto[]>(`${API_BASE_URL}/jobs/applications/${jobId}/employer`, {
      headers
    });
  }

  updateApplication(payload: UpdateApplicationRequestDto): Observable<string> {
    const headers = this.buildAuthHeaders(true);
    return this.http.patch(`${API_BASE_URL}/jobs/applications/employer`, payload, {
      headers,
      responseType: 'text'
    });
  }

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
