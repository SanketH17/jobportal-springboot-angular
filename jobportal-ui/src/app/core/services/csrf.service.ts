import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { finalize, map, shareReplay, tap } from 'rxjs/operators';

import { API_BASE_URL, API_MEDIA_TYPE } from '../config/api.config';
import { CsrfHeader, CsrfTokenResponse } from '../models/csrf.model';

@Injectable({ providedIn: 'root' })
export class CsrfService {
  private cachedToken: CsrfTokenResponse | null = null;
  private inFlight$: Observable<CsrfTokenResponse> | null = null;

  constructor(private http: HttpClient) {}

  getToken(): Observable<CsrfTokenResponse> {
    if (this.cachedToken) {
      return of(this.cachedToken);
    }

    if (this.inFlight$) {
      return this.inFlight$;
    }

    const headers = new HttpHeaders({ Accept: API_MEDIA_TYPE });

    this.inFlight$ = this.http
      .get<CsrfTokenResponse>(`${API_BASE_URL}/csrf-token/public`, { headers })
      .pipe(
        tap((token) => {
          this.cachedToken = token;
        }),
        finalize(() => {
          this.inFlight$ = null;
        }),
        shareReplay(1)
      );

    return this.inFlight$;
  }

  getHeader(): Observable<CsrfHeader> {
    return this.getToken().pipe(
      map((token) => ({ headerName: token.headerName, token: token.token }))
    );
  }

  clearToken(): void {
    this.cachedToken = null;
  }
}
