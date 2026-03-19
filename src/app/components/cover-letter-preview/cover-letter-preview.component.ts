import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CoverLetter } from '../../models/cover-letter.model';

@Component({
  selector: 'app-cover-letter-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cover-letter-preview.component.html',
  styleUrls: ['./cover-letter-preview.component.scss']
})
export class CoverLetterPreviewComponent {
  @Input() coverLetter: CoverLetter | null = null;

  copy(): void {
    if (!this.coverLetter) {
      return;
    }
    navigator.clipboard?.writeText(this.coverLetter.content).catch(() => {});
  }

  download(): void {
    if (!this.coverLetter) {
      return;
    }
    const blob = new Blob([this.coverLetter.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const fileName = `cover-letter-${(this.coverLetter.companyName || 'company').replace(/\s+/g, '-').toLowerCase()}.txt`;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}
