import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Profile } from '../../models/profile.model';
import { ProfileService } from '../../services/profile.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  profileForm!: FormGroup;
  tones = ['Professional', 'Friendly', 'Formal'];

  constructor(
    private fb: FormBuilder,
    private profileService: ProfileService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.profileForm = this.fb.group({
      fullName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      skills: [''],
      experienceSummary: [''],
      preferredTone: ['Professional']
    });

    const savedProfile = this.profileService.getProfile();
    if (savedProfile) {
      this.profileForm.patchValue(savedProfile);
    }

    const currentUser = this.authService.getCurrentUser();
    if (currentUser) {
      const mergedProfile: Profile = {
        fullName: savedProfile?.fullName?.trim() ? savedProfile.fullName : currentUser.fullName,
        email: savedProfile?.email?.trim() ? savedProfile.email : currentUser.email,
        phone: savedProfile?.phone ?? '',
        skills: savedProfile?.skills ?? '',
        experienceSummary: savedProfile?.experienceSummary ?? '',
        preferredTone: savedProfile?.preferredTone ?? 'Professional'
      };

      this.profileForm.patchValue(mergedProfile);

      if (!savedProfile || savedProfile.fullName !== mergedProfile.fullName || savedProfile.email !== mergedProfile.email) {
        this.profileService.saveProfile(mergedProfile);
      }
    }
  }

  get f() {
    return this.profileForm.controls;
  }

  onSubmit(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const profile: Profile = this.profileForm.value;
    this.profileService.saveProfile(profile);
    console.log('Profile saved:', profile);
  }
}
