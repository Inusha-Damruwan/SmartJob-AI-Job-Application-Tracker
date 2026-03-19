import { Routes } from '@angular/router';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { AddJobComponent } from './components/add-job/add-job.component';
import { JobTrackingComponent } from './components/job-tracking/job-tracking.component';
import { ResumeAnalyzerComponent } from './components/resume-analyzer/resume-analyzer.component';
import { AiCoverLetterComponent } from './components/ai-cover-letter/ai-cover-letter.component';
import { ProfileComponent } from './components/profile/profile.component';
import { LoginComponent } from './components/login/login.component';
import { authMatchGuard, guestOnlyGuard } from './auth.guard';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';

export const routes: Routes = [
  {
    path: 'login',
    component: AuthLayoutComponent,
    canActivate: [guestOnlyGuard],
    children: [{ path: '', component: LoginComponent }]
  },
  {
    path: '',
    component: MainLayoutComponent,
    canMatch: [authMatchGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'add-job', component: AddJobComponent },
      { path: 'job-tracking', component: JobTrackingComponent },
      { path: 'resume-analyzer', component: ResumeAnalyzerComponent },
      { path: 'ai-cover-letter', component: AiCoverLetterComponent },
      { path: 'profile', component: ProfileComponent }
    ]
  },
  { path: '**', redirectTo: 'login' }
];