export interface Job {
  id?: number;
  companyName: string;
  jobTitle: string;
  location: string;
  applicationLink: string;
  status: string;
  appliedDate: string;
  deadline: string;
  notes: string;
  interviewDate?: string;
  createdAt?: string;
  updatedAt?: string;
}
