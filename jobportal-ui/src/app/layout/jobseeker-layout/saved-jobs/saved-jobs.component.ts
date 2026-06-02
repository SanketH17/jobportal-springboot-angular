import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import { SavedJobResponseDto } from '../../../core/models/job.model';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-saved-jobs',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './saved-jobs.component.html',
  styleUrls: ['./saved-jobs.component.css']
})
export class SavedJobsComponent implements OnInit, OnDestroy {
  savedJobs: SavedJobResponseDto[] = [];
  isLoading = true;
  errorMessage = '';

  successMessage = '';
  toastErrorMessage = '';
  private successTimeoutId: number | null = null;
  private errorTimeoutId: number | null = null;

  skeletonItems = Array.from({ length: 4 });

  // Apply modal
  showApplyModal = false;
  selectedJob: SavedJobResponseDto | null = null;
  coverLetter = '';
  isApplying = false;
  appliedJobIds = new Set<number>();

  private readonly destroy$ = new Subject<void>();

  constructor(private userService: UserService, private router: Router) {}

  ngOnInit(): void {
    this.loadSavedJobs();
    this.loadAppliedIds();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
  }

  private loadSavedJobs(): void {
    this.isLoading = true;
    this.userService
      .getSavedJobs()
      .pipe(
        finalize(() => { this.isLoading = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (jobs) => { this.savedJobs = jobs ?? []; },
        error: () => { this.errorMessage = 'Failed to load saved jobs.'; }
      });
  }

  private loadAppliedIds(): void {
    this.userService
      .getMyApplications()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (apps) => {
          this.appliedJobIds = new Set((apps ?? []).map((a) => a.job?.id).filter((id): id is number => id !== undefined));
        },
        error: () => { /* silently ignore */ }
      });
  }

  unsave(jobId: number): void {
    this.userService
      .unsaveJob(jobId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.savedJobs = this.savedJobs.filter((sj) => sj.id !== jobId);
          this.setSuccessToast('Job removed from saved list.');
        },
        error: () => { this.setToastError('Failed to remove saved job.'); }
      });
  }

  openApplyModal(sj: SavedJobResponseDto): void {
    if (this.appliedJobIds.has(sj.id ?? -1)) return;
    this.selectedJob = sj;
    this.coverLetter = '';
    this.showApplyModal = true;
  }

  confirmApply(): void {
    if (!this.selectedJob) return;
    this.isApplying = true;

    this.userService
      .applyForJob({ jobId: this.selectedJob.id, coverLetter: this.coverLetter.trim() || undefined })
      .pipe(
        finalize(() => { this.isApplying = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          this.appliedJobIds.add(this.selectedJob!.id);
          this.closeApplyModal();
          this.setSuccessToast('Application submitted!');
        },
        error: (err: HttpErrorResponse) => {
          this.closeApplyModal();
          this.setToastError(
            err?.error?.errorMessage ||
            (typeof err?.error === 'string' ? err.error : null) ||
            'Failed to apply.'
          );
        }
      });
  }

  closeApplyModal(): void {
    this.showApplyModal = false;
    this.selectedJob = null;
    this.coverLetter = '';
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

  isApplied(jobId?: number): boolean {
    return jobId !== undefined && this.appliedJobIds.has(jobId);
  }

  trackById(_: number, item: SavedJobResponseDto): number {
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
