import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { DashboardSummary } from '../models/dashboard.model';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private readonly apiUrl = 'http://localhost:8080/api/dashboard';

  /** Subject to trigger dashboard refresh */
  private refreshDashboard$ = new Subject<void>();
  refreshDashboard = this.refreshDashboard$.asObservable();

  constructor(private http: HttpClient) {}

  getSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${this.apiUrl}/summary`, {
      headers: this.buildHeaders()
    });
  }

  /** Trigger dashboard refresh (e.g., after job is created) */
  triggerRefresh(): void {
    this.refreshDashboard$.next();
  }

  private buildHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') ?? '';

    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }
}
