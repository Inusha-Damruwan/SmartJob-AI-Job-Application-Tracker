import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ResumeAnalysis } from '../../models/resume-analysis.model';

@Component({
  selector: 'app-resume-results',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './resume-results.component.html',
  styleUrls: ['./resume-results.component.scss']
})
export class ResumeResultsComponent {

  @Input() result: ResumeAnalysis | null = null;

}
