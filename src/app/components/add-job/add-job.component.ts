import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { trigger, transition, style, animate } from '@angular/animations';
import { Job } from '../../models/job.model';
import { JobService } from '../../services/job.service';
import { DashboardService } from '../../services/dashboard.service';

@Component({
  selector: 'app-add-job',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-job.component.html',
  styleUrls: ['./add-job.component.scss'],
  animations: [
    trigger('fadeSlide', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ opacity: 0, transform: 'translateY(-10px)' }))
      ])
    ])
  ]
})
export class AddJobComponent implements OnInit {
  jobForm!: FormGroup;
  statusOptions: string[] = ['Saved', 'Applied', 'Interview', 'Rejected', 'Offer'];
  isSubmitting = false;
  showSuccess = false;
  showError = false;
  errorMessage = '';
  todayDate: string = new Date().toISOString().split('T')[0];

  constructor(
    private fb: FormBuilder,
    private jobService: JobService,
    private dashboardService: DashboardService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
  }

  private initializeForm(): void {
    this.jobForm = this.fb.group(
      {
        companyName: ['', [Validators.required, Validators.maxLength(100)]],
        jobTitle: ['', [Validators.required, Validators.maxLength(100)]],
        location: ['', [Validators.maxLength(100)]],
        applicationLink: ['', [
          Validators.maxLength(1024),
          Validators.pattern('^https?://.+')
        ]],
        status: ['Saved', Validators.required],
        appliedDate: [''],
        deadline: [''],
        notes: ['', [Validators.maxLength(2000)]]
      },
      {
        validators: [this.dateRangeValidator('appliedDate', 'deadline')]
      }
    );
  }

  get f() {
    return this.jobForm.controls;
  }

  private dateRangeValidator(startField: string, endField: string) {
    return (formGroup: FormGroup) => {
      const start = formGroup.get(startField)?.value;
      const end = formGroup.get(endField)?.value;

      const endControl = formGroup.get(endField);

      if (!endControl) return null;

      if (start && end && new Date(start) > new Date(end)) {
        endControl.setErrors({ ...(endControl.errors || {}), dateRange: true });
        return { dateRange: true };
      }

      if (endControl.errors?.['dateRange']) {
        const { dateRange, ...rest } = endControl.errors;
        endControl.setErrors(Object.keys(rest).length ? rest : null);
      }

      return null;
    };
  }

  onSubmit(): void {
    if (this.jobForm.invalid) {
      this.markFormGroupTouched(this.jobForm);
      return;
    }

    this.isSubmitting = true;
    this.showError = false;
    this.errorMessage = '';

    const payload: Job = {
      companyName: this.jobForm.value.companyName?.trim() || '',
      jobTitle: this.jobForm.value.jobTitle?.trim() || '',
      location: this.jobForm.value.location?.trim() || '',
      applicationLink: this.jobForm.value.applicationLink?.trim() || '',
      status: this.jobForm.value.status || 'Saved',
      appliedDate: this.jobForm.value.appliedDate || '',
      deadline: this.jobForm.value.deadline || '',
      notes: this.jobForm.value.notes?.trim() || ''
    };

    // Create job on backend
    this.jobService.createJob(payload).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        this.showSuccess = true;

        // Reset form
        this.jobForm.reset({
          status: 'Saved',
          companyName: '',
          jobTitle: '',
          location: '',
          applicationLink: '',
          appliedDate: '',
          deadline: '',
          notes: ''
        });

        // Trigger dashboard refresh so new job appears immediately
        setTimeout(() => {
          this.dashboardService.triggerRefresh();
        }, 500);

        // Hide success message after 3 seconds
        setTimeout(() => {
          this.showSuccess = false;
        }, 3000);

        console.log('Job created successfully:', response);
      },
      error: (error) => {
        this.isSubmitting = false;
        this.showError = true;
        this.errorMessage = error?.error?.message || 'Failed to create job. Please try again.';
        console.error('Failed to create job:', error);
      }
    });
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();

      if ((control as any).controls) {
        this.markFormGroupTouched(control as FormGroup);
      }
    });
  }

  hasError(fieldName: string, errorType: string): boolean {
    const control = this.f[fieldName];
    return !!(control?.touched && control?.errors?.[errorType]);
  }

  getFieldErrors(fieldName: string): string | null {
    const errors = this.f[fieldName]?.errors;
    return errors ? Object.keys(errors).join(', ') : null;
  }
}
