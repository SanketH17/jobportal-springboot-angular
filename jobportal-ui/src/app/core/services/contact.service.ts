import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_BASE_URL, API_MEDIA_TYPE } from '../config/api.config';
import {
  ContactAdminMessage,
  ContactPage,
  ContactQueryParams,
  ContactRequestDto
} from '../models/contact.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ContactService {
  constructor(private http: HttpClient, private authService: AuthService) {}

  sendMessage(payload: ContactRequestDto): Observable<string> {
    const headers = new HttpHeaders({
      'Content-Type': API_MEDIA_TYPE
    });

    return this.http.post(`${API_BASE_URL}/contacts/public`, payload, {
      headers,
      responseType: 'text'
    });
  }

  getNewMessages(): Observable<ContactAdminMessage[]>;
  getNewMessages(params: ContactQueryParams): Observable<ContactPage<ContactAdminMessage>>;
  getNewMessages(
    params?: ContactQueryParams
  ): Observable<ContactAdminMessage[] | ContactPage<ContactAdminMessage>> {
    const headers = this.buildAuthHeaders(false);

    if (!params) {
      return this.http.get<ContactAdminMessage[]>(`${API_BASE_URL}/contacts/admin`, { headers });
    }

    return this.getPaged(params.pageNumber, params.pageSize, params.sortBy, params.sortDir);
  }

  getSorted(sortBy = 'createdAt', sortDir: 'asc' | 'desc' = 'asc'): Observable<ContactAdminMessage[]> {
    const headers = this.buildAuthHeaders(false);

    return this.http.get<ContactAdminMessage[]>(`${API_BASE_URL}/contacts/sort/admin`, {
      headers,
      params: {
        sortBy,
        sortDir
      }
    });
  }

  getPaged(
    pageNumber = 0,
    pageSize = 10,
    sortBy = 'createdAt',
    sortDir: 'asc' | 'desc' = 'asc'
  ): Observable<ContactPage<ContactAdminMessage>> {
    const headers = this.buildAuthHeaders(false);

    return this.http.get<ContactPage<ContactAdminMessage>>(`${API_BASE_URL}/contacts/page/admin`, {
      headers,
      params: {
        pageNumber,
        pageSize,
        sortBy,
        sortDir
      }
    });
  }

  closeMessage(id: number): Observable<string> {
    const headers = this.buildAuthHeaders(true);
    return this.http.patch(`${API_BASE_URL}/contacts/${id}/status/admin`, null, {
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
