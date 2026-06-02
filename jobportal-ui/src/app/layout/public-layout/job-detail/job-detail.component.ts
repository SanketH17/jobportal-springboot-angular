import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import { CompanyJobSummary } from '../../../core/models/company.model';
import { JobApplicationRequestDto, JobApplicationResponseDto } from '../../../core/models/job.model';
import { AuthService } from '../../../core/services/auth.service';
import { CompanyService } from '../../../core/services/company.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-job-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './job-detail.component.html',
  styleUrls: ['./job-detail.component.css']
})
export class JobDetailComponent implements OnInit, OnDestroy {
  job: CompanyJobSummary | null = null;
  isLoading = true;
  errorMessage = '';

  isSaved = false;
  isApplied = false;

  // Apply modal
  showApplyModal = false;
  coverLetter = '';
  isApplying = false;

  // Withdraw modal
  showWithdrawModal = false;
  isWithdrawing = false;

  // Toast
  successMessage = '';
  toastErrorMessage = '';
  private successTimeoutId: number | null = null;
  private errorTimeoutId: number | null = null;

  private jobId: number | null = null;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private companyService: CompanyService,
    private userService: UserService,
    readonly authService: AuthService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const idStr = params.get('id');
      const parsed = Number(idStr);
      if (!idStr || Number.isNaN(parsed)) {
        this.isLoading = false;
        this.errorMessage = 'Invalid job ID.';
        return;
      }
      this.jobId = parsed;
      this.loadJob(parsed);
    });

    this.authService.isJobSeeker$.pipe(takeUntil(this.destroy$)).subscribe((isJS) => {
      if (isJS && this.jobId) {
        this.loadSavedStatus(this.jobId);
        this.loadAppliedStatus(this.jobId);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
  }

  private loadJob(jobId: number): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.companyService
      .getPublicCompanies()
      .pipe(
        finalize(() => { this.isLoading = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (companies) => {
          for (const company of (companies ?? [])) {
            const found = (company.jobs ?? []).find((j) => j.id === jobId);
            if (found) {
              this.job = {
                ...found,
                companyId: company.id,
                companyName: found.companyName || company.name
              } as CompanyJobSummary;
              return;
            }
          }
          this.errorMessage = 'Job not found.';
        },
        error: () => { this.errorMessage = 'Failed to load job details.'; }
      });
  }

  private loadSavedStatus(jobId: number): void {
    this.userService
      .getSavedJobs()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (saved) => {
          this.isSaved = (saved ?? []).some((s) => s.id === jobId);
        },
        error: () => { /* silently ignore */ }
      });
  }

  private loadAppliedStatus(jobId: number): void {
    this.userService
      .getMyApplications()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (apps) => {
          this.isApplied = (apps ?? []).some((a) => a.job?.id === jobId);
        },
        error: () => { /* silently ignore */ }
      });
  }

  toggleSave(): void {
    const user = this.authService.getCurrentUser();
    if (!user) { this.router.navigate(['/login']); return; }
    if (user.role !== 'ROLE_JOB_SEEKER') {
      this.setToastError('Only job seekers can save jobs.');
      return;
    }
    if (!this.job) return;

    if (this.isSaved) {
      this.userService
        .unsaveJob(this.job.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => { this.isSaved = false; this.setSuccessToast('Job removed from saved list.'); },
          error: () => { this.setToastError('Failed to unsave job.'); }
        });
    } else {
      this.userService
        .saveJob(this.job.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => { this.isSaved = true; this.setSuccessToast('Job saved!'); },
          error: (err: HttpErrorResponse) => {
            this.setToastError(err?.error?.errorMessage || 'Failed to save job.');
          }
        });
    }
  }

  openApplyModal(): void {
    const user = this.authService.getCurrentUser();
    if (!user) { this.router.navigate(['/login']); return; }
    if (user.role !== 'ROLE_JOB_SEEKER') {
      this.setToastError('Only job seekers can apply for jobs.');
      return;
    }
    this.coverLetter = '';
    this.showApplyModal = true;
  }

  confirmApply(): void {
    if (!this.job) return;
    this.isApplying = true;

    const payload: JobApplicationRequestDto = {
      jobId: this.job.id,
      coverLetter: this.coverLetter.trim() || undefined
    };

    this.userService
      .applyForJob(payload)
      .pipe(
        finalize(() => { this.isApplying = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (_: JobApplicationResponseDto) => {
          this.isApplied = true;
          this.closeApplyModal();
          this.setSuccessToast('Application submitted successfully!');
        },
        error: (err: HttpErrorResponse) => {
          this.closeApplyModal();
          this.setToastError(
            err?.error?.errorMessage ||
            (typeof err?.error === 'string' ? err.error : null) ||
            'Failed to apply. Please try again.'
          );
        }
      });
  }

  closeApplyModal(): void {
    this.showApplyModal = false;
    this.coverLetter = '';
  }

  openWithdrawModal(): void { this.showWithdrawModal = true; }

  confirmWithdraw(): void {
    if (!this.job) return;
    this.isWithdrawing = true;

    this.userService
      .withdrawApplication(this.job.id)
      .pipe(
        finalize(() => { this.isWithdrawing = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          this.isApplied = false;
          this.closeWithdrawModal();
          this.setSuccessToast('Application withdrawn successfully.');
        },
        error: (err: HttpErrorResponse) => {
          this.closeWithdrawModal();
          this.setToastError(
            err?.error?.errorMessage ||
            (typeof err?.error === 'string' ? err.error : null) ||
            'Failed to withdraw. Please try again.'
          );
        }
      });
  }

  closeWithdrawModal(): void { this.showWithdrawModal = false; }

  parseList(raw?: string | null): string[] {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [raw];
    } catch {
      return raw.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }

  formatSalary(min?: number, max?: number, currency = 'USD', period?: string): string {
    if (!Number.isFinite(min) || !Number.isFinite(max)) return 'N/A';
    const str = `${currency} ${((min ?? 0) / 1000).toFixed(0)}k – ${((max ?? 0) / 1000).toFixed(0)}k`;
    return period ? `${str} / ${period}` : str;
  }

  getTimeAgo(dateString?: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'N/A';
    const diffH = Math.floor((Date.now() - date.getTime()) / 3_600_000);
    return diffH < 24 ? `${diffH}h ago` : `${Math.floor(diffH / 24)}d ago`;
  }

  getWorkTypeClass(workType?: string): string {
    switch (workType) {
      case 'Remote': return 'badge badge--green';
      case 'Hybrid': return 'badge badge--blue';
      default: return 'badge badge--gray';
    }
  }

  private setSuccessToast(msg: string, duration = 3000): void {
    this.successMessage = msg;
    this.toastErrorMessage = '';
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    this.successTimeoutId = window.setTimeout(() => { this.successMessage = ''; }, duration);
  }

  private setToastError(msg: string, duration = 4000): void {
    this.toastErrorMessage = msg;
    this.successMessage = '';
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
    this.errorTimeoutId = window.setTimeout(() => { this.toastErrorMessage = ''; }, duration);
  }
}
