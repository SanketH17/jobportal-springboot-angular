import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

import { API_BASE_URL, API_MEDIA_TYPE } from '../config/api.config';
import { AuthUserDto, LoginRequestDto, LoginResponseDto, RegisterRequestDto } from '../models/auth.model';

const TOKEN_KEY = 'jobportal.jwt';
const USER_KEY = 'jobportal.user';

@Injectable({ providedIn: 'root' })


export class AuthService {
  private readonly userSubject = new BehaviorSubject<AuthUserDto | null>(null);
  readonly currentUser$ = this.userSubject.asObservable();

  readonly isAdmin$ = this.currentUser$.pipe(map((u) => u?.role === 'ROLE_ADMIN'));
  readonly isEmployer$ = this.currentUser$.pipe(map((u) => u?.role === 'ROLE_EMPLOYER'));
  readonly isJobSeeker$ = this.currentUser$.pipe(map((u) => u?.role === 'ROLE_JOB_SEEKER'));

  constructor(private http: HttpClient) {
    const storedUser = this.readUserFromStorage();
    if (storedUser) {
      this.userSubject.next(storedUser);
    }
  }

  login(payload: LoginRequestDto): Observable<LoginResponseDto> {
    const headers = new HttpHeaders({
      Accept: API_MEDIA_TYPE,
      'Content-Type': 'application/json'
    });

    return this.http
      .post<LoginResponseDto>(`${API_BASE_URL}/auth/login/public`, payload, { headers })
      .pipe(
        tap((response) => {
          if (response?.jwtToken && response.user) {
            this.setSession(response.user, response.jwtToken);
          }
        })
      );
  }



  register(payload: RegisterRequestDto): Observable<string> {
    const headers = new HttpHeaders({
      Accept: API_MEDIA_TYPE,
      'Content-Type': API_MEDIA_TYPE
    });

    return this.http.post<string>(`${API_BASE_URL}/auth/register/public`, payload, { headers });
  }

  logout(): Observable<string> {
    const token = this.getToken();

    if (!token) {
      this.clearSession();
      return of('Logged out successfully');
    }

    const headers = new HttpHeaders({
      Accept: API_MEDIA_TYPE,
      Authorization: `Bearer ${token}`
    });

    return this.http.post<string>(`${API_BASE_URL}/auth/logout`, null, { headers }).pipe(
      tap(() => {
        this.clearSession();
      }),
      catchError((error) => {
        this.clearSession();
        return throwError(() => error);
      })
    );
  }



  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getCurrentUser(): AuthUserDto | null {
    const cachedUser = this.userSubject.value;
    if (cachedUser) {
      return cachedUser;
    }

    const storedUser = this.readUserFromStorage();
    if (storedUser) {
      this.userSubject.next(storedUser);
    }

    return storedUser;
  }

  isAuthenticated(): boolean {
    return !!this.getToken() && !!this.getCurrentUser();
  }



  clearSession(): void {
    this.clearStorage();
    this.userSubject.next(null);
  }

  private setSession(user: AuthUserDto, token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.userSubject.next(user);
  }

  private readUserFromStorage(): AuthUserDto | null {
    const rawUser = localStorage.getItem(USER_KEY);
    if (!rawUser) {
      return null;
    }

    try {
      return JSON.parse(rawUser) as AuthUserDto;
    } catch (error) {
      this.clearStorage();
      return null;
    }
  }

  private clearStorage(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}
