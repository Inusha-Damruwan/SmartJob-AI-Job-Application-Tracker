import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType, HttpResponse } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { filter, map, tap } from 'rxjs/operators';
import { ResumeAnalysis } from '../models/resume-analysis.model';

export type AnalysisStage = 'uploading' | 'extracting' | 'matching' | 'finalizing';

@Injectable({
  providedIn: 'root'
})
export class ResumeService {
  private progressSubject = new Subject<{ stage: AnalysisStage }>();
  private readonly apiUrl = 'http://localhost:8080/api/resume';

  constructor(private http: HttpClient) {}

  getProgress(): Observable<{ stage: AnalysisStage }> {
    return this.progressSubject.asObservable();
  }

  analyzeResume(file: File, jobDescription: string): Observable<ResumeAnalysis> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('jobDescription', jobDescription);
    const token = localStorage.getItem('token') ?? '';

    this.progressSubject.next({ stage: 'uploading' });

    return this.http.post<ResumeAnalysis>(`${this.apiUrl}/analyze`, formData, {
      observe: 'events',
      reportProgress: true,
      headers: {
        Authorization: `Bearer ${token}`
      }
    }).pipe(
      tap((event: HttpEvent<ResumeAnalysis>) => {
        if (event.type === HttpEventType.UploadProgress) {
          this.progressSubject.next({ stage: 'uploading' });
        } else if (event.type === HttpEventType.ResponseHeader) {
          this.progressSubject.next({ stage: 'extracting' });
        } else if (event.type === HttpEventType.DownloadProgress) {
          this.progressSubject.next({ stage: 'matching' });
        }
      }),
      filter((event: HttpEvent<ResumeAnalysis>): event is HttpResponse<ResumeAnalysis> => {
        return event.type === HttpEventType.Response;
      }),
      map((event: HttpResponse<ResumeAnalysis>) => {
        this.progressSubject.next({ stage: 'finalizing' });

        if (!event.body) {
          throw new Error('Invalid resume analysis response');
        }

        return event.body;
      })
    );
  }
}