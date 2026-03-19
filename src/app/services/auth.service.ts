import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';

interface SessionUser {
  id?: number;
  fullName: string;
  email: string;
}

interface AuthResponse {
  token: string;
  user: SessionUser;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = 'http://localhost:8080/api/auth';
  private readonly tokenKey = 'token';
  private readonly sessionKey = 'smartjob_session';

  constructor(private http: HttpClient) {}

  signUp(fullName: string, email: string, password: string): Observable<{ ok: boolean; message: string }> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/signup`, {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password
    }).pipe(
      tap((response) => this.storeAuth(response)),
      map(() => ({ ok: true, message: 'Account created successfully.' })),
      catchError((error) => {
        const message = this.resolveAuthErrorMessage(error, 'Unable to create account.');
        return of({ ok: false, message });
      })
    );
  }

  signIn(email: string, password: string): Observable<{ ok: boolean; message: string }> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, {
      email: email.trim().toLowerCase(),
      password
    }).pipe(
      tap((response) => this.storeAuth(response)),
      map(() => ({ ok: true, message: 'Signed in successfully.' })),
      catchError((error) => {
        const message = this.resolveAuthErrorMessage(error, 'Invalid email or password.');
        return of({ ok: false, message });
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.sessionKey);
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem(this.tokenKey);
  }

  getCurrentUser(): SessionUser | null {
    const raw = localStorage.getItem(this.sessionKey);
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as SessionUser;
      if (!parsed?.email || !parsed?.fullName) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private setSession(user: SessionUser): void {
    const session: SessionUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email
    };
    localStorage.setItem(this.sessionKey, JSON.stringify(session));
  }

  private storeAuth(response: AuthResponse): void {
    localStorage.setItem(this.tokenKey, response.token);
    this.setSession(response.user);
  }

  private resolveAuthErrorMessage(error: any, fallback: string): string {
    const fromBody = error?.error;

    if (typeof fromBody === 'string' && fromBody.trim()) {
      return fromBody;
    }

    if (fromBody && typeof fromBody === 'object') {
      const message = fromBody.message || fromBody.error || fromBody.detail;
      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }

    if (error?.status === 401 || error?.status === 403) {
      return 'Invalid email or password.';
    }

    return fallback;
  }
}