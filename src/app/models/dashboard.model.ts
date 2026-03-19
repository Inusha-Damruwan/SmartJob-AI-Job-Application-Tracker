export interface DashboardRecentActivity {
  title: string;
  subtitle: string;
  date: string;
  status: string;
}

export interface DashboardUpcomingInterview {
  company: string;
  role: string;
  date: string;
}

export interface DashboardPipelineDistribution {
  label: string;
  value: number;
}

export interface DashboardSummary {
  totalJobs: number;
  saved: number;
  applied: number;
  interviews: number;
  rejected: number;
  offers: number;
  conversionRate: number;
  weeklyInterviews: number;
  applicationGoalTarget: number;
  applicationGoalCompleted: number;
  stageTrendText: string;
  recentActivities: DashboardRecentActivity[];
  upcomingInterviews: DashboardUpcomingInterview[];
  pipelineDistribution: DashboardPipelineDistribution[];
}
