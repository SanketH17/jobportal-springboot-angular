import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { API_BASE_URL, API_MEDIA_TYPE } from '../config/api.config';
import { CompanyAdminDto, CompanyAdminRequestDto, CompanyPublicDto } from '../models/company.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class CompanyService {
  constructor(private http: HttpClient, private authService: AuthService) {}

  getPublicCompanies(): Observable<CompanyPublicDto[]> {
    const headers = new HttpHeaders({ Accept: API_MEDIA_TYPE });
    return this.http.get<CompanyPublicDto[]>(`${API_BASE_URL}/companies/public`, { headers });
  }

  getAdminCompanies(): Observable<CompanyAdminDto[]> {
    const headers = this.buildAuthHeaders(false);
    return this.http
      .get<CompanyAdminDto[]>(`${API_BASE_URL}/companies/admin`, { headers })
      .pipe(map((companies) => (companies ?? []).map(this.normalizeCompanyNumbers)));
  }

  createAdminCompany(payload: CompanyAdminRequestDto): Observable<CompanyAdminDto> {
    const headers = this.buildAuthHeaders(true);
    return this.http
      .post<CompanyAdminDto>(`${API_BASE_URL}/companies/admin`, payload, { headers })
      .pipe(map(this.normalizeCompanyNumbers));
  }

  updateAdminCompany(id: number, payload: CompanyAdminRequestDto): Observable<string> {
    const headers = this.buildAuthHeaders(true);
    return this.http.put(`${API_BASE_URL}/companies/${id}/admin`, payload, {
      headers,
      responseType: 'text'
    });
  }

  deleteAdminCompany(id: number): Observable<void> {
    const headers = this.buildAuthHeaders(false);
    return this.http.delete<void>(`${API_BASE_URL}/companies/${id}/admin`, { headers });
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

  private normalizeCompanyNumbers(company: CompanyAdminDto): CompanyAdminDto {
    return {
      ...company,
      rating: company.rating !== null && company.rating !== undefined ? Number(company.rating) : null,
      founded: company.founded !== null && company.founded !== undefined ? Number(company.founded) : null,
      employees: company.employees !== null && company.employees !== undefined ? Number(company.employees) : null
    };
  }
}
