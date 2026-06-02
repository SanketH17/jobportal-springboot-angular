import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import { JobApplicationResponseDto } from '../../../core/models/job.model';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-applied-jobs',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './applied-jobs.component.html',
  styleUrls: ['./applied-jobs.component.css']
})
export class AppliedJobsComponent implements OnInit, OnDestroy {
  applications: JobApplicationResponseDto[] = [];
  isLoading = true;
  errorMessage = '';

  successMessage = '';
  toastErrorMessage = '';
  private successTimeoutId: number | null = null;
  private errorTimeoutId: number | null = null;

  skeletonItems = Array.from({ length: 4 });

  // Withdraw modal
  showWithdrawModal = false;
  jobToWithdraw: number | null = null;
  isWithdrawing = false;

  private readonly destroy$ = new Subject<void>();

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.loadApplications();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
  }

  private loadApplications(): void {
    this.isLoading = true;
    this.userService
      .getMyApplications()
      .pipe(
        finalize(() => { this.isLoading = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (apps) => {
          // Sort by appliedAt desc
          this.applications = (apps ?? []).sort((a, b) => {
            const da = new Date(a.appliedAt ?? 0).getTime();
            const db = new Date(b.appliedAt ?? 0).getTime();
            return db - da;
          });
        },
        error: () => { this.errorMessage = 'Failed to load applications.'; }
      });
  }

  openWithdrawModal(jobId: number): void {
    this.jobToWithdraw = jobId;
    this.showWithdrawModal = true;
  }

  confirmWithdraw(): void {
    if (this.jobToWithdraw === null) return;
    this.isWithdrawing = true;
    const jobId = this.jobToWithdraw;

    this.userService
      .withdrawApplication(jobId)
      .pipe(
        finalize(() => { this.isWithdrawing = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          this.applications = this.applications.filter((a) => a.job?.id !== jobId);
          this.closeWithdrawModal();
          this.setSuccessToast('Application withdrawn successfully.');
        },
        error: (err: HttpErrorResponse) => {
          this.closeWithdrawModal();
          this.setToastError(
            err?.error?.errorMessage ||
            (typeof err?.error === 'string' ? err.error : null) ||
            'Failed to withdraw application.'
          );
        }
      });
  }

  closeWithdrawModal(): void {
    this.showWithdrawModal = false;
    this.jobToWithdraw = null;
  }

  getStatusClass(status?: string): string {
    switch ((status ?? '').toUpperCase()) {
      case 'PENDING':
      case 'APPLIED': return 'badge--blue';
      case 'IN_REVIEW':
      case 'REVIEWED': return 'badge--yellow';
      case 'INTERVIEW':
      case 'INTERVIEWED': return 'badge--purple';
      case 'HIRED':
      case 'OFFERED': return 'badge--green';
      case 'REJECTED': return 'badge--red';
      default: return 'badge--gray';
    }
  }

  formatSalary(min?: number, max?: number): string {
    if (!Number.isFinite(min) || !Number.isFinite(max)) return 'N/A';
    return `$${((min ?? 0) / 1000).toFixed(0)}k – $${((max ?? 0) / 1000).toFixed(0)}k`;
  }

  getTimeAgo(dateString?: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'N/A';
    const diffH = Math.floor((Date.now() - date.getTime()) / 3_600_000);
    return diffH < 24 ? `${diffH}h ago` : `${Math.floor(diffH / 24)}d ago`;
  }

  trackById(_: number, item: JobApplicationResponseDto): number {
    return item.id;
  }

  private setSuccessToast(msg: string): void {
    this.successMessage = msg;
    this.toastErrorMessage = '';
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    this.successTimeoutId = window.setTimeout(() => { this.successMessage = ''; }, 3000);
  }

  private setToastError(msg: string): void {
    this.toastErrorMessage = msg;
    this.successMessage = '';
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
    this.errorTimeoutId = window.setTimeout(() => { this.toastErrorMessage = ''; }, 4000);
  }
}
