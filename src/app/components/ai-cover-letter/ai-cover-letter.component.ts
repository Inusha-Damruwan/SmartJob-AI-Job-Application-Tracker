import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

@Component({
  selector: 'app-ai-cover-letter',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './ai-cover-letter.component.html',
  styleUrls: ['./ai-cover-letter.component.scss']
})
export class AiCoverLetterComponent implements OnInit {
  form!: FormGroup;
  tones = ['Professional', 'Friendly', 'Formal'];

  generated = '';
  editing = false;

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      companyName: ['', [Validators.required, Validators.maxLength(120)]],
      jobTitle: ['', [Validators.required, Validators.maxLength(120)]],
      jobDescription: ['', Validators.maxLength(2000)],
      userSkills: ['', Validators.maxLength(1000)],
      tone: ['Professional', Validators.required]
    });
  }

  get f() {
    return this.form.controls;
  }

  generate(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const vals = this.form.value;

    this.generated =
      `Dear Hiring Team at ${vals.companyName},\n\n` +
      `I am writing to express my interest in the ${vals.jobTitle} role. ` +
      `With experience in ${vals.userSkills || 'relevant skills'}, I believe I can contribute to your team.\n\n` +
      `${vals.jobDescription ? 'Regarding the position: ' + vals.jobDescription + '\n\n' : ''}` +
      `${vals.tone === 'Friendly' ? 'I am excited about the opportunity to work together.\n\n' : ''}` +
      `Thank you for considering my application.\n\nSincerely,\n[Your Name]`;

    this.editing = false;
  }

  enableEdit(): void {
    this.editing = true;
  }

  copyToClipboard(): void {
    if (!this.generated) return;
    navigator.clipboard?.writeText(this.generated).catch(() => {});
  }

  download(): void {
    if (!this.generated) return;

    const blob = new Blob([this.generated], {
      type: 'text/plain;charset=utf-8'
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cover-letter-${(this.form.value.companyName || 'company')
      .replace(/\s+/g, '-')
      .toLowerCase()}.txt`;

    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}