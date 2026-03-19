export interface AnalysisEvidenceItem {
  title: string;
  evidence: string;
}

export interface MissingSkillItem {
  skill: string;
  reason: string;
}

export interface ResumeAnalysis {
  matchScore: number;
  aiSummary: string;
  strengths: AnalysisEvidenceItem[];
  missingSkills: MissingSkillItem[];
  recommendations: string[];
  improvementSuggestions: string[];
  usedFallback: boolean;
  source: 'hybrid' | 'fallback';
}