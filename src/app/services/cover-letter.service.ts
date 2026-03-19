import { Injectable } from '@angular/core';
import { CoverLetter } from '../models/cover-letter.model';

@Injectable({
  providedIn: 'root'
})
export class CoverLetterService {
  constructor() { }

  generateCoverLetter(
    companyName: string,
    jobTitle: string,
    jobDescription: string,
    skills: string,
    tone: string
  ): CoverLetter {
    const greeting = `Dear Hiring Manager at ${companyName},`;
    const intro = `I am writing to express my interest in the ${jobTitle} position at ${companyName}.`;

    const skillsSentence = skills
      ? ` I bring experience in ${skills}.`
      : '';

    const jdSentence = jobDescription
      ? ` Based on the role description (${jobDescription.slice(0, 200)}${jobDescription.length > 200 ? '...' : ''}), I believe my background aligns well with your needs.`
      : '';

    const toneSentence = tone === 'Friendly'
      ? ' I am excited about the opportunity to collaborate with your team and contribute positively.'
      : tone === 'Formal'
      ? ' I respectfully submit my application and look forward to the possibility of discussing how I can contribute to your organization.'
      : ' I am confident that my skills and experience will allow me to make a meaningful contribution to your team.';

    const closing = 'Thank you for considering my application. I look forward to the opportunity to discuss how I can contribute to your team.';

    const signature = 'Sincerely,\n[Your Name]';

    const content = [
      greeting,
      '',
      intro + skillsSentence + jdSentence + toneSentence,
      '',
      closing,
      '',
      signature
    ].join('\n');

    const coverLetter: CoverLetter = {
      companyName,
      jobTitle,
      jobDescription,
      skills,
      tone,
      content
    };

    return coverLetter;
  }
}
