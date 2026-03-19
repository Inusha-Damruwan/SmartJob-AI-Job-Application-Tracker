import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Subscription, finalize } from 'rxjs';
import { Job } from '../../models/job.model';
import { JobService } from '../../services/job.service';

@Component({
  selector: 'app-job-tracking',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './job-tracking.component.html',
  styleUrls: ['./job-tracking.component.scss']
})
export class JobTrackingComponent implements OnInit, OnDestroy {
  search = new FormControl('');
  statusFilter = new FormControl('All');
  statusOptions = ['All', 'Saved', 'Applied', 'Interview', 'Rejected', 'Offer'];

  jobs: Job[] = [];
  filteredJobs: Job[] = [];

  loading = false;
  errorMessage = '';
  isDeleteModalOpen = false;
  pendingDeleteJob: Job | null = null;

  private fetchSub?: Subscription;
  private createdSub?: Subscription;
  private searchSub?: Subscription;
  private statusSub?: Subscription;

  constructor(private jobService: JobService) {}

  ngOnInit(): void {
    this.searchSub = this.search.valueChanges.subscribe(() => {
      this.applyFilters();
    });

    this.statusSub = this.statusFilter.valueChanges.subscribe(() => {
      this.applyFilters();
    });

    this.createdSub = this.jobService.jobCreated.subscribe({
      next: () => this.fetchJobs()
    });

    this.fetchJobs();
  }

  ngOnDestroy(): void {
    this.fetchSub?.unsubscribe();
    this.createdSub?.unsubscribe();
    this.searchSub?.unsubscribe();
    this.statusSub?.unsubscribe();
  }

  get activePipelineCount(): number {
    return this.jobs.filter(j => (j.status ?? '').toLowerCase() !== 'rejected').length;
  }

  get interviewCount(): number {
    return this.countByStatus('Interview');
  }

  get offerCount(): number {
    return this.countByStatus('Offer');
  }

  get savedJobsCount(): number {
    return this.countByStatus('Saved');
  }

  get nextDeadlineLabel(): string {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const upcoming = this.jobs
      .map(j => this.toDate(j.deadline))
      .filter((date): date is Date => !!date)
      .filter(date => date.getTime() >= now.getTime())
      .sort((a, b) => a.getTime() - b.getTime());

    if (!upcoming.length) {
      return 'No deadline';
    }

    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric'
    }).format(upcoming[0]);
  }

  badgeClass(status: string): string {
    switch ((status || '').toLowerCase()) {
      case 'saved':
        return 'status-saved';
      case 'applied':
        return 'status-applied';
      case 'interview':
        return 'status-interview';
      case 'rejected':
        return 'status-rejected';
      case 'offer':
        return 'status-offer';
      default:
        return 'status-saved';
    }
  }

  edit(job: Job): void {
    console.log('Edit job', job);
  }

  openDeleteModal(job: Job): void {
    this.pendingDeleteJob = job;
    this.isDeleteModalOpen = true;
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen = false;
    this.pendingDeleteJob = null;
  }

  confirmDelete(): void {
    if (!this.pendingDeleteJob?.id) {
      return;
    }

    this.jobService.deleteJob(this.pendingDeleteJob.id).subscribe({
      next: () => {
        this.closeDeleteModal();
        this.fetchJobs();
      },
      error: (error) => {
        console.error('Failed to delete job:', error);
        this.errorMessage = 'Unable to delete job right now.';
        this.closeDeleteModal();
      }
    });
  }

  private fetchJobs(): void {
    this.loading = true;
    this.errorMessage = '';
    this.fetchSub?.unsubscribe();

    this.fetchSub = this.jobService.loadJobs()
      .pipe(
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: (jobs) => {
          this.jobs = Array.isArray(jobs) ? jobs : [];
          this.applyFilters();
          console.log('Loaded jobs:', this.jobs);
        },
        error: (error) => {
          console.error('Failed to load jobs:', error);
          this.errorMessage = 'Unable to load jobs.';
          this.jobs = [];
          this.filteredJobs = [];
        }
      });
  }

  private applyFilters(): void {
    const q = (this.search.value || '').toString().toLowerCase().trim();
    const status = (this.statusFilter.value || 'All').toString().toLowerCase();

    this.filteredJobs = this.jobs.filter((j) => {
      const companyName = (j.companyName ?? '').toString().toLowerCase();
      const jobStatus = (j.status ?? '').toString().toLowerCase();

      const matchesCompany = !q || companyName.includes(q);
      const matchesStatus = status === 'all' || jobStatus === status;

      return matchesCompany && matchesStatus;
    });
  }

  private countByStatus(status: string): number {
    return this.jobs.filter(j => (j.status ?? '').toLowerCase() === status.toLowerCase()).length;
  }

  private toDate(value?: string): Date | null {
    if (!value) {
      return null;
    }

    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isDeleteModalOpen) {
      this.closeDeleteModal();
    }
  }
}