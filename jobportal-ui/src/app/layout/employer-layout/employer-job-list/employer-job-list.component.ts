import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import {
  EMPLOYER_JOB_STATUS_OPTIONS,
  EmployerJobStatus,
  EmployerJobSummary
} from '../../../core/models/job.model';
import { AuthService } from '../../../core/services/auth.service';
import { JobService } from '../../../core/services/job.service';

@Component({
  selector: 'app-employer-job-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './employer-job-list.component.html',
  styleUrls: ['./employer-job-list.component.css']
})
export class EmployerJobListComponent implements OnInit, OnDestroy {
  readonly skeletonRows = Array.from({ length: 6 });
  readonly statusOptions = EMPLOYER_JOB_STATUS_OPTIONS;

  jobs: EmployerJobSummary[] = [];
  companyInfo: { id?: number; name?: string; logo?: string } | null = null;

  isLoading = true;
  errorMessage = '';
  successMessage = '';

  updatingJobIds = new Set<number>();
  showConfirmModal = false;
  pendingStatusChange:
    | { jobId: number; newStatus: EmployerJobStatus; jobTitle?: string }
    | null = null;

  private readonly destroy$ = new Subject<void>();
  private successTimeoutId: number | null = null;
  private errorTimeoutId: number | null = null;

  constructor(
    private jobService: JobService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.consumeNavigationState();
    this.loadJobs();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    if (this.successTimeoutId) {
      window.clearTimeout(this.successTimeoutId);
    }

    if (this.errorTimeoutId) {
      window.clearTimeout(this.errorTimeoutId);
    }
  }

  loadJobs(): void {
    const token = this.authService.getToken();
    if (!token) {
      this.jobs = [];
      this.companyInfo = null;
      this.isLoading = false;
      this.setErrorMessage('You are not authenticated. Please login again.', false);
      return;
    }

    this.isLoading = true;

    this.jobService
      .getEmployerJobs()
      .pipe(
        finalize(() => {
          this.isLoading = false;
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (jobs) => {
          const jobList = Array.isArray(jobs) ? jobs : [];
          this.jobs = jobList;
          this.errorMessage = '';

          if (jobList.length > 0) {
            this.companyInfo = {
              id: jobList[0].companyId,
              name: jobList[0].companyName,
              logo: jobList[0].companyLogo
            };
          } else {
            this.companyInfo = null;
          }
        },
        error: (error: HttpErrorResponse) => {
          this.jobs = [];
          this.companyInfo = null;
          this.handleError(error);
        }
      });
  }

  formatSalary(min?: number, max?: number, currency = 'USD'): string {
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return 'N/A';
    }

    const minValue = Number(min);
    const maxValue = Number(max);
    return `${currency} ${(minValue / 1000).toFixed(0)}k - ${(maxValue / 1000).toFixed(0)}k`;
  }

  getTimeAgo(dateString?: string): string {
    if (!dateString) {
      return 'N/A';
    }

    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
      return 'N/A';
    }

    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    }

    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  }

  getStatusClass(status?: string): string {
    const normalized = (status || '').toUpperCase();
    if (normalized === 'ACTIVE') {
      return 'status-pill status-pill--active';
    }
    if (normalized === 'CLOSED') {
      return 'status-pill status-pill--closed';
    }
    if (normalized === 'DRAFT') {
      return 'status-pill status-pill--draft';
    }
    return 'status-pill status-pill--default';
  }

  getStatusSelectClass(status?: string): string {
    const normalized = (status || '').toUpperCase();
    if (normalized === 'ACTIVE') {
      return 'status-select status-select--active';
    }
    if (normalized === 'CLOSED') {
      return 'status-select status-select--closed';
    }
    if (normalized === 'DRAFT') {
      return 'status-select status-select--draft';
    }
    return 'status-select status-select--default';
  }

  promptStatusChange(job: EmployerJobSummary, newStatus: string): void {
    if (!job?.id || this.isUpdating(job.id)) {
      return;
    }

    const normalized = (newStatus || '').toUpperCase();
    if (!this.isEmployerJobStatus(normalized)) {
      this.setErrorMessage('Invalid status selection. Please choose a valid status.');
      return;
    }

    if ((job.status || '').toUpperCase() === normalized) {
      return;
    }

    this.pendingStatusChange = {
      jobId: job.id,
      newStatus: normalized,
      jobTitle: job.title
    };
    this.showConfirmModal = true;
  }

  cancelStatusChange(): void {
    this.showConfirmModal = false;
    this.pendingStatusChange = null;
  }

  confirmStatusChange(): void {
    if (!this.pendingStatusChange) {
      return;
    }

    const { jobId, newStatus } = this.pendingStatusChange;
    if (this.isUpdating(jobId)) {
      return;
    }

    this.successMessage = '';
    this.errorMessage = '';
    this.showConfirmModal = false;
    this.updatingJobIds.add(jobId);

    this.jobService
      .updateStatus(jobId, newStatus)
      .pipe(
        finalize(() => {
          this.updatingJobIds.delete(jobId);
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (response) => {
          const updatedStatus = response?.status || newStatus;
          this.jobs = this.jobs.map((job) =>
            job.id === jobId ? { ...job, status: updatedStatus } : job
          );
          this.setSuccessMessage(`Job status updated to ${updatedStatus}.`, 3000);
          this.pendingStatusChange = null;
        },
        error: (error: HttpErrorResponse) => {
          this.pendingStatusChange = null;
          this.handleError(error);
        }
      });
  }

  isUpdating(jobId?: number): boolean {
    if (!jobId) {
      return false;
    }

    return this.updatingJobIds.has(jobId);
  }

  getStatusValue(status?: string): EmployerJobStatus {
    const normalized = (status || '').toUpperCase();
    return this.isEmployerJobStatus(normalized) ? normalized : 'DRAFT';
  }

  getStatusHint(status?: EmployerJobStatus): string {
    if (status === 'CLOSED') {
      return 'Closing this job will stop accepting new applications.';
    }
    if (status === 'DRAFT') {
      return 'Setting to draft will hide this job from job seekers.';
    }
    if (status === 'ACTIVE') {
      return 'Activating this job will make it visible to job seekers.';
    }
    return '';
  }

  trackById(index: number, job: EmployerJobSummary): number {
    return job.id ?? index;
  }

  private consumeNavigationState(): void {
    const navigation = this.router.getCurrentNavigation();
    const state = (navigation?.extras.state ?? history.state) as { message?: string; type?: string };

    if (state?.message) {
      if (state.type === 'error') {
        this.setErrorMessage(state.message);
      } else {
        this.setSuccessMessage(state.message, 3000);
      }
    }
  }

  private handleError(error: HttpErrorResponse): void {
    const response = error?.error;

    if (typeof response === 'string' && response.includes('<!DOCTYPE html>')) {
      this.authService.clearSession();
      this.setErrorMessage('Authentication failed. Please login again.', false);
      return;
    }

    if (error.status === 401) {
      this.authService.clearSession();
      this.setErrorMessage('Authentication failed. Please login again.', false);
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/employer/jobs' } });
      return;
    }

    if (error.status === 403) {
      this.setErrorMessage('Access forbidden. Employer permissions required.');
      return;
    }

    this.setErrorMessage(response?.message || response?.error || 'Failed to fetch jobs. Please try again.');
  }

  private isEmployerJobStatus(value: string): value is EmployerJobStatus {
    return EMPLOYER_JOB_STATUS_OPTIONS.includes(value as EmployerJobStatus);
  }

  private setSuccessMessage(message: string, autoClearMs?: number): void {
    this.successMessage = message;

    if (this.successTimeoutId) {
      window.clearTimeout(this.successTimeoutId);
    }

    if (autoClearMs) {
      this.successTimeoutId = window.setTimeout(() => {
        this.successMessage = '';
      }, autoClearMs);
    }
  }

  private setErrorMessage(message: string, autoClear = true): void {
    this.errorMessage = message;

    if (this.errorTimeoutId) {
      window.clearTimeout(this.errorTimeoutId);
    }

    if (autoClear) {
      this.errorTimeoutId = window.setTimeout(() => {
        this.errorMessage = '';
      }, 5000);
    }
  }
}
