import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ResumeService } from '../../services/resume.service';
import { ResumeAnalysis } from '../../models/resume-analysis.model';
import { finalize, Subscription } from 'rxjs';

@Component({
  selector: 'app-resume-analyzer',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './resume-analyzer.component.html',
  styleUrls: ['./resume-analyzer.component.scss']
})
export class ResumeAnalyzerComponent implements OnInit, OnDestroy {

  analyzerForm!: FormGroup;
  selectedFileName = '';
  selectedFile: File | null = null;
  isAnalyzing = false;
  isDragActive = false;
  analysisProgress: 'uploading' | 'extracting' | 'matching' | 'finalizing' | null = null;

  analysisResult: ResumeAnalysis | null = null;

  private analysisCache = new Map<string, ResumeAnalysis>();
  private sub?: Subscription;
  private progressSub?: Subscription;

  constructor(
    private fb: FormBuilder,
    private resumeService: ResumeService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.analyzerForm = this.fb.group({
      jobDescription: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  get f() {
    return this.analyzerForm.controls;
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files.length ? input.files[0] : null;

    if (file) {
      this.setSelectedFile(file);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragActive = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragActive = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragActive = false;

    const file = event.dataTransfer?.files && event.dataTransfer.files.length
      ? event.dataTransfer.files[0]
      : null;

    if (file) {
      this.setSelectedFile(file);
    }
  }

  private generateCacheKey(file: File, jobDescription: string): string {
    return `${file.name}_${file.size}_${jobDescription.trim().slice(0, 120)}_${jobDescription.length}`;
  }

  analyzeResume(): void {
    if (this.analyzerForm.invalid || !this.selectedFile) {
      this.analyzerForm.markAllAsTouched();
      return;
    }

    const jd = this.analyzerForm.value.jobDescription as string;
    const cacheKey = this.generateCacheKey(this.selectedFile, jd);

    this.sub?.unsubscribe();
    this.progressSub?.unsubscribe();

    if (this.analysisCache.has(cacheKey)) {
      this.analysisResult = this.analysisCache.get(cacheKey) || null;
      this.isAnalyzing = false;
      this.analysisProgress = null;
      this.cdr.detectChanges();
      return;
    }

    this.isAnalyzing = true;
    this.analysisProgress = 'uploading';
    this.analysisResult = null;

    this.progressSub = this.resumeService.getProgress().subscribe({
      next: (progress) => {
        this.analysisProgress = progress.stage;
        this.cdr.detectChanges();
      }
    });

    this.sub = this.resumeService
      .analyzeResume(this.selectedFile, jd)
      .pipe(
        finalize(() => {
          this.isAnalyzing = false;
          this.analysisProgress = null;
          this.progressSub?.unsubscribe();
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res: ResumeAnalysis) => {
          console.log('Resume analysis response:', res);
          const normalized = this.normalizeAnalysisResponse(res);
          this.analysisResult = normalized;
          this.analysisCache.set(cacheKey, normalized);
        },
        error: (err) => {
          console.error('Resume analysis error:', err);
          this.analysisResult = null;
        }
      });
  }

  reset(): void {
    this.sub?.unsubscribe();
    this.progressSub?.unsubscribe();

    this.analyzerForm.reset();
    this.selectedFileName = '';
    this.selectedFile = null;
    this.isDragActive = false;
    this.analysisResult = null;
    this.isAnalyzing = false;
    this.analysisProgress = null;
  }

  private setSelectedFile(file: File): void {
    this.selectedFile = file;
    this.selectedFileName = file.name;
  }

  private normalizeAnalysisResponse(res: ResumeAnalysis): ResumeAnalysis {
    return {
      matchScore: typeof res?.matchScore === 'number' ? res.matchScore : 0,
      aiSummary: res?.aiSummary ?? '',
      strengths: Array.isArray(res?.strengths) ? res.strengths : [],
      missingSkills: Array.isArray(res?.missingSkills) ? res.missingSkills : [],
      recommendations: Array.isArray(res?.recommendations) ? res.recommendations : [],
      improvementSuggestions: Array.isArray(res?.improvementSuggestions) ? res.improvementSuggestions : [],
      usedFallback: !!res?.usedFallback,
      source: res?.source === 'fallback' ? 'fallback' : 'hybrid'
    };
  }

  getAnalysisButtonText(): string {
    switch (this.analysisProgress) {
      case 'extracting':
        return 'Extracting resume text...';
      case 'matching':
        return 'Matching job description...';
      case 'finalizing':
        return 'Finalizing analysis...';
      default:
        return 'Uploading CV...';
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.progressSub?.unsubscribe();
  }
}