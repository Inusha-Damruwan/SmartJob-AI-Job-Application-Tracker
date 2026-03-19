import {
  Component,
  OnDestroy,
  OnInit,
  ViewChild,
  ElementRef,
  AfterViewInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { Chart, ChartConfiguration, Plugin, registerables } from 'chart.js';
import {
  DashboardPipelineDistribution,
  DashboardRecentActivity,
  DashboardSummary,
  DashboardUpcomingInterview
} from '../../models/dashboard.model';
import { DashboardService } from '../../services/dashboard.service';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('statusChart', { static: false })
  private chartCanvas?: ElementRef<HTMLCanvasElement>;

  loading = true;
  errorMessage = '';
  noPipelineData = false;

  private chartLabels: string[] = [];
  private chartValues: number[] = [];
  private sub?: Subscription;
  private chart?: Chart<'doughnut', number[], string>;
  private viewReady = false;
  private dataReady = false;
  private chartFrameId: number | null = null;

  totalJobs = 0;
  saved = 0;
  applied = 0;
  interview = 0;
  rejected = 0;
  offer = 0;
  goalTarget = 20;
  goalCompleted = 0;
  conversionRate = 0;
  weeklyInterviews = 0;
  stageTrendText = 'No stage trend available yet.';

  recentActivities: DashboardRecentActivity[] = [];
  upcomingInterviews: DashboardUpcomingInterview[] = [];
  insights = 'No insights available yet.';

  private refreshSubscription?: Subscription;

  constructor(private dashboardService: DashboardService) {}

  ngOnInit(): void {
    this.loadDashboard();

    this.refreshSubscription = this.dashboardService.refreshDashboard.subscribe(() => {
      this.loadDashboard();
    });
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.queueChartRefresh();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.refreshSubscription?.unsubscribe();
    if (this.chartFrameId !== null) {
      cancelAnimationFrame(this.chartFrameId);
      this.chartFrameId = null;
    }
    this.destroyChart();
  }

  private loadDashboard(): void {
    this.loading = true;
    this.dataReady = false;
    this.errorMessage = '';

    this.sub?.unsubscribe();

    this.sub = this.dashboardService.getSummary().subscribe({
      next: (summary) => {
        this.applySummary(summary);
        this.loading = false;
        this.dataReady = true;

        this.queueChartRefresh();
      },
      error: (error) => {
        console.error('Dashboard summary fetch failed:', error);
        this.errorMessage = 'Unable to load dashboard data.';
        this.loading = false;
        this.dataReady = false;
        this.setChartData([]);
        this.destroyChart();
      }
    });
  }

  get goalProgress(): number {
    const progress = this.goalTarget ? (this.goalCompleted / this.goalTarget) * 100 : 0;
    return Math.min(100, Math.max(0, Math.round(progress)));
  }

  cardIcons = {
    total: '📊',
    applied: '✉️',
    interview: '🎯',
    rejected: '⛔',
    offer: '🎉'
  };

  getCardProgress(status: string): number {
    if (!this.totalJobs) return 0;

    const count =
      status === 'applied'
        ? this.applied
        : status === 'interview'
        ? this.interview
        : status === 'rejected'
        ? this.rejected
        : status === 'offer'
        ? this.offer
        : 0;

    return Math.round((count / this.totalJobs) * 100);
  }

  private applySummary(summary: DashboardSummary): void {
    this.totalJobs = summary.totalJobs ?? 0;
    this.saved = summary.saved ?? 0;
    this.applied = summary.applied ?? 0;
    this.interview = summary.interviews ?? 0;
    this.rejected = summary.rejected ?? 0;
    this.offer = summary.offers ?? 0;
    this.conversionRate = summary.conversionRate ?? 0;
    this.weeklyInterviews = summary.weeklyInterviews ?? 0;
    this.goalTarget = summary.applicationGoalTarget ?? 20;
    this.goalCompleted = summary.applicationGoalCompleted ?? this.totalJobs;
    this.stageTrendText = summary.stageTrendText || 'No stage trend available yet.';

    this.recentActivities = summary.recentActivities ?? [];
    this.upcomingInterviews = summary.upcomingInterviews ?? [];
    this.insights = this.buildInsight(summary);

    this.setChartData(summary.pipelineDistribution ?? []);
  }

  private buildInsight(summary: DashboardSummary): string {
    if (!summary.totalJobs) {
      return 'You have not added any jobs yet. Start by adding a role to build your pipeline.';
    }

    if ((summary.offers ?? 0) > 0) {
      return `Great progress. You already have ${summary.offers} offer${summary.offers > 1 ? 's' : ''} in your pipeline.`;
    }

    if ((summary.interviews ?? 0) > 0) {
      return `Momentum is building. You currently have ${summary.interviews} interview${summary.interviews > 1 ? 's' : ''} in progress.`;
    }

    if ((summary.applied ?? 0) > 0) {
      return `Your pipeline is active with ${summary.applied} applied role${summary.applied > 1 ? 's' : ''}. Focus on follow-ups and interview prep.`;
    }

    if ((summary.saved ?? 0) > 0) {
      return `You have ${summary.saved} saved role${summary.saved > 1 ? 's' : ''}. Start applying to move your pipeline forward.`;
    }

    return 'No insights available yet.';
  }

  private setChartData(distribution: DashboardPipelineDistribution[]): void {
    this.chartLabels = distribution.map((item) => item.label);
    this.chartValues = distribution.map((item) => item.value);

    if (!this.chartLabels.length) {
      this.chartLabels = ['Saved', 'Applied', 'Interviews', 'Rejected', 'Offers'];
      this.chartValues = [this.saved, this.applied, this.interview, this.rejected, this.offer];
    }

    this.noPipelineData = this.chartValues.every((value) => value === 0);
  }

  private initOrRefreshChart(): void {
    if (!this.viewReady || !this.dataReady || !this.chartCanvas?.nativeElement || this.loading || this.errorMessage) {
      return;
    }

    if (this.chart) {
      this.chart.data.labels = this.chartLabels;
      this.chart.data.datasets[0].data = this.getChartValues();
      this.chart.update();
      return;
    }

    this.initChart();
  }

  private initChart(): void {
    if (!this.chartCanvas?.nativeElement) return;

    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.destroyChart();

    const centerTextPlugin: Plugin<'doughnut'> = {
      id: 'centerText',
      afterDraw: (chart) => {
        const meta = chart.getDatasetMeta(0);
        const firstArc = meta?.data?.[0];
        if (!firstArc) return;

        const x = firstArc.x;
        const y = firstArc.y;

        chart.ctx.save();
        chart.ctx.textAlign = 'center';
        chart.ctx.textBaseline = 'middle';

        chart.ctx.fillStyle = '#94a3b8';
        chart.ctx.font = '600 12px Inter, Poppins, Segoe UI, sans-serif';
        chart.ctx.fillText('Total Jobs', x, y - 12);

        chart.ctx.fillStyle = '#0f172a';
        chart.ctx.font = '800 34px Inter, Poppins, Segoe UI, sans-serif';
        chart.ctx.fillText(`${this.totalJobs}`, x, y + 14);

        chart.ctx.restore();
      }
    };

    const config: ChartConfiguration<'doughnut', number[], string> = {
      type: 'doughnut',
      plugins: [centerTextPlugin],
      data: {
        labels: this.chartLabels,
        datasets: [
          {
            data: this.getChartValues(),
            backgroundColor: ['#64748b', '#3b82f6', '#6366f1', '#ef4444', '#22c55e'],
            borderColor: 'rgba(255,255,255,0.85)',
            borderWidth: 2,
            borderRadius: 10,
            spacing: 3,
            hoverOffset: 12
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        animation: {
          duration: 950,
          easing: 'easeOutQuart'
        },
        interaction: {
          mode: 'nearest',
          intersect: false
        },
        hover: {
          mode: 'nearest',
          intersect: false
        },
        plugins: {
          legend: {
            position: 'bottom',
            align: 'center',
            labels: {
              font: {
                family: 'Inter, Poppins, Segoe UI, sans-serif',
                size: 12,
                weight: 600 as any
              },
              color: '#475569',
              padding: 16,
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 11,
              boxHeight: 11
            }
          },
          tooltip: {
            displayColors: true,
            usePointStyle: true,
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            borderColor: 'rgba(148, 163, 184, 0.45)',
            borderWidth: 1,
            bodyColor: '#e2e8f0',
            titleColor: '#f8fafc',
            titleFont: {
              weight: 700 as any
            },
            padding: 10,
            cornerRadius: 10
          }
        },
        onHover: (_event, elements, chart) => {
          chart.canvas.style.cursor = elements.length ? 'pointer' : 'default';
        }
      }
    };

    this.chart = new Chart(ctx, config);
  }

  private destroyChart(): void {
    if (this.chart) {
      this.chart.destroy();
      this.chart = undefined;
    }
  }

  private queueChartRefresh(): void {
    if (this.chartFrameId !== null) {
      cancelAnimationFrame(this.chartFrameId);
    }

    this.chartFrameId = requestAnimationFrame(() => {
      this.chartFrameId = null;
      this.initOrRefreshChart();
    });
  }

  private getChartValues(): number[] {
    return this.chartValues.length
      ? this.chartValues
      : [this.saved, this.applied, this.interview, this.rejected, this.offer];
  }
}