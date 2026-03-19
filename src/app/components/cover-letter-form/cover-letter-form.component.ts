import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CoverLetter } from '../../models/cover-letter.model';
import { CoverLetterService } from '../../services/cover-letter.service';
import { ProfileService } from '../../services/profile.service';
import { CoverLetterPreviewComponent } from '../cover-letter-preview/cover-letter-preview.component';

@Component({
  selector: 'app-cover-letter-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, CoverLetterPreviewComponent],
  templateUrl: './cover-letter-form.component.html',
  styleUrls: ['./cover-letter-form.component.scss']
})
export class CoverLetterFormComponent implements OnInit {
  form!: FormGroup;
  tones = ['Professional', 'Friendly', 'Formal'];

  generatedLetter: CoverLetter | null = null;
  showPreview = false;

  constructor(
    private fb: FormBuilder,
    private coverLetterService: CoverLetterService,
    private profileService: ProfileService
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      companyName: ['', [Validators.required, Validators.maxLength(120)]],
      jobTitle: ['', [Validators.required, Validators.maxLength(120)]],
      jobDescription: ['', Validators.maxLength(2000)],
      skills: ['', Validators.maxLength(1000)],
      tone: ['Professional', Validators.required]
    });

    const profile = this.profileService.getProfile();
    if (profile) {
      this.form.patchValue({
        skills: profile.skills || '',
        tone: profile.preferredTone || this.form.get('tone')?.value
      });
    }
  }

  get f() {
    return this.form.controls;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const vals = this.form.value;

    this.generatedLetter = this.coverLetterService.generateCoverLetter(
      vals.companyName,
      vals.jobTitle,
      vals.jobDescription,
      vals.skills,
      vals.tone
    );

    this.showPreview = true;
  }
}
