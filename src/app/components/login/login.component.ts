import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProfileService } from '../../services/profile.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly router = inject(Router);

  readonly mode = signal<'signin' | 'signup'>('signin');
  readonly message = signal<string>('');
  readonly submitting = signal(false);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  readonly isSignUp = computed(() => this.mode() === 'signup');

  onGetStarted(): void {
    this.toggleMode('signup');
  }

  toggleMode(mode: 'signin' | 'signup'): void {
    this.mode.set(mode);
    this.message.set('');

    if (mode === 'signin') {
      this.form.controls.fullName.clearValidators();
      this.form.controls.fullName.setValue('');
    } else {
      this.form.controls.fullName.setValidators([Validators.required]);
    }

    this.form.controls.fullName.updateValueAndValidity();
  }

  submit(): void {
    this.message.set('');

    if (this.isSignUp()) {
      this.form.controls.fullName.setValidators([Validators.required]);
    } else {
      this.form.controls.fullName.clearValidators();
    }
    this.form.controls.fullName.updateValueAndValidity();

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);

    const { fullName, email, password } = this.form.getRawValue();

    const auth$ = this.isSignUp()
      ? this.authService.signUp(fullName, email, password)
      : this.authService.signIn(email, password);

    auth$.subscribe((result) => {
      this.submitting.set(false);

      if (!result.ok) {
        this.message.set(result.message);
        return;
      }

      const currentUser = this.authService.getCurrentUser();
      if (currentUser) {
        const existingProfile = this.profileService.getProfile();
        this.profileService.saveProfile({
          fullName: currentUser.fullName,
          email: currentUser.email,
          phone: existingProfile?.phone ?? '',
          skills: existingProfile?.skills ?? '',
          experienceSummary: existingProfile?.experienceSummary ?? '',
          preferredTone: existingProfile?.preferredTone ?? 'Professional'
        });
      }

      this.router.navigateByUrl('/dashboard');
    });
  }
}