import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, catchError, map, of, tap, timeout } from 'rxjs';
import { Job } from '../models/job.model';

@Injectable({ providedIn: 'root' })
export class JobService {
  private readonly apiUrl = 'http://localhost:8080/api/jobs';
  private readonly jobsSubject = new BehaviorSubject<Job[]>([]);

  private jobCreatedSubject = new Subject<Job>();
  jobCreated = this.jobCreatedSubject.asObservable();

  constructor(private http: HttpClient) {}

  getJobsSnapshot(): Job[] {
    return [...this.jobsSubject.value];
  }

  getJobs$(): Observable<Job[]> {
    return this.jobsSubject.asObservable();
  }

  loadJobs(): Observable<Job[]> {
    return this.http.get<unknown>(this.apiUrl, {
      headers: this.buildHeaders()
    }).pipe(
      timeout(10000),
      map((response) => this.extractJobArray(response)),
      map((jobs) => jobs.map((job) => this.normalizeJob(job))),
      tap((jobs) => {
        console.log('Job API response normalized:', jobs);
        this.jobsSubject.next(jobs);
      }),
      catchError((error) => {
        console.error('loadJobs() failed:', error);
        this.jobsSubject.next([]);
        throw error;
      })
    );
  }

  createJob(job: Job): Observable<Job> {
    const requestBody = {
      companyName: job.companyName,
      jobTitle: job.jobTitle,
      location: job.location,
      applicationLink: job.applicationLink,
      status: this.convertStatusToBackendFormat(job.status),
      appliedDate: job.appliedDate || null,
      deadline: job.deadline || null,
      notes: job.notes
    };

    return this.http.post<any>(this.apiUrl, requestBody, {
      headers: this.buildHeaders()
    }).pipe(
      map((response) => this.normalizeJob(response)),
      tap((createdJob) => {
        this.jobCreatedSubject.next(createdJob);

        this.loadJobs().subscribe({
          next: () => {},
          error: (error) => console.error('Failed to refresh jobs after create:', error)
        });
      })
    );
  }

  deleteJob(jobId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${jobId}`, {
      headers: this.buildHeaders()
    }).pipe(
      tap(() => {
        this.loadJobs().subscribe({
          next: () => {},
          error: (error) => console.error('Failed to refresh jobs after delete:', error)
        });
      })
    );
  }

  private buildHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');

    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }

  private convertStatusToBackendFormat(status: string): string {
    const mapping: Record<string, string> = {
      Saved: 'SAVED',
      Applied: 'APPLIED',
      Interview: 'INTERVIEW',
      Rejected: 'REJECTED',
      Offer: 'OFFER'
    };

    return mapping[status] || (status || 'SAVED').toUpperCase();
  }

  private normalizeStatusForUi(status: string): string {
    const mapping: Record<string, string> = {
      SAVED: 'Saved',
      APPLIED: 'Applied',
      INTERVIEW: 'Interview',
      REJECTED: 'Rejected',
      OFFER: 'Offer'
    };

    return mapping[status] || status;
  }

  private extractJobArray(response: unknown): any[] {
    if (Array.isArray(response)) {
      return response;
    }

    if (response && typeof response === 'object') {
      const payload = response as {
        content?: unknown;
        jobs?: unknown;
        data?: unknown;
      };

      if (Array.isArray(payload.content)) {
        return payload.content;
      }

      if (Array.isArray(payload.jobs)) {
        return payload.jobs;
      }

      if (Array.isArray(payload.data)) {
        return payload.data;
      }
    }

    return [];
  }

  private normalizeJob(job: any): Job {
    const source = job ?? {};

    return {
      id: source.id,
      companyName: source.companyName ?? source.company ?? '',
      jobTitle: source.jobTitle ?? source.title ?? '',
      location: source.location ?? '',
      applicationLink: source.applicationLink ?? source.link ?? '',
      status: this.normalizeStatusForUi((source.status ?? 'SAVED').toString()),
      appliedDate: source.appliedDate ?? source.applied_on ?? '',
      deadline: source.deadline ?? '',
      notes: source.notes ?? '',
      interviewDate: source.interviewDate ?? '',
      createdAt: source.createdAt ?? '',
      updatedAt: source.updatedAt ?? ''
    };
  }
}