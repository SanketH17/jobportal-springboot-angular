import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import { CompanyJobSummary } from '../../../core/models/company.model';
import { JobApplicationRequestDto, JobApplicationResponseDto } from '../../../core/models/job.model';
import { AuthService } from '../../../core/services/auth.service';
import { CompanyService } from '../../../core/services/company.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-jobs',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './jobs.component.html',
  styleUrls: ['./jobs.component.css']
})
export class JobsComponent implements OnInit, OnDestroy {
  readonly skeletonItems = Array.from({ length: 6 });

  allJobs: CompanyJobSummary[] = [];
  filteredJobs: CompanyJobSummary[] = [];
  paginatedJobs: CompanyJobSummary[] = [];

  savedJobIds = new Set<number>();
  appliedJobIds = new Set<number>();

  isLoading = true;
  errorMessage = '';

  // Filters
  searchTerm = '';
  locationFilter = '';
  categoryFilter = '';
  experienceFilter = '';
  workTypeFilter = '';
  remoteOnly = false;
  sortBy = 'recent';

  // Pagination
  currentPage = 1;
  readonly jobsPerPage = 20;
  totalPages = 1;

  // Apply modal
  showApplyModal = false;
  pendingApplyJob: CompanyJobSummary | null = null;
  coverLetter = '';
  isApplying = false;

  // Withdraw modal
  showWithdrawModal = false;
  pendingWithdrawJobId: number | null = null;
  isWithdrawing = false;

  // Toast
  successMessage = '';
  toastErrorMessage = '';

  private successTimeoutId: number | null = null;
  private errorTimeoutId: number | null = null;
  private readonly destroy$ = new Subject<void>();

  readonly categories = ['Technology', 'Marketing', 'Sales', 'Design', 'Finance', 'Operations', 'Other'];
  readonly experienceLevels = ['Entry-level', 'Mid-level', 'Senior-level', 'Executive'];
  readonly workTypes = ['Remote', 'Hybrid', 'On-site'];

  constructor(
    private companyService: CompanyService,
    private userService: UserService,
    readonly authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadJobs();
    this.authService.isJobSeeker$.pipe(takeUntil(this.destroy$)).subscribe((isJobSeeker) => {
      if (isJobSeeker) {
        this.loadSavedJobIds();
        this.loadAppliedJobIds();
      } else {
        this.savedJobIds.clear();
        this.appliedJobIds.clear();
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
  }

  loadJobs(): void {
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
          const jobs: CompanyJobSummary[] = [];
          for (const company of (companies ?? [])) {
            if (company.jobs?.length) {
              for (const job of company.jobs) {
                jobs.push({
                  ...job,
                  companyId: company.id,
                  companyName: job.companyName || company.name
                } as CompanyJobSummary);
              }
            }
          }
          this.allJobs = jobs;
          this.applyFilters();
        },
        error: (err: HttpErrorResponse) => {
          this.errorMessage = err?.error?.errorMessage || 'Failed to load jobs. Please try again.';
        }
      });
  }

  private loadSavedJobIds(): void {
    this.userService
      .getSavedJobs()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (saved) => {
          this.savedJobIds = new Set((saved ?? []).map((s) => s.id).filter(Boolean) as number[]);
        },
        error: () => { /* silently ignore */ }
      });
  }

  private loadAppliedJobIds(): void {
    this.userService
      .getMyApplications()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (apps) => {
          this.appliedJobIds = new Set((apps ?? []).map((a) => a.job?.id).filter(Boolean) as number[]);
        },
        error: () => { /* silently ignore */ }
      });
  }

  applyFilters(): void {
    let result = [...this.allJobs];

    if (this.searchTerm.trim()) {
      const q = this.searchTerm.toLowerCase();
      result = result.filter(
        (j) =>
          j.title?.toLowerCase().includes(q) ||
          j.companyName?.toLowerCase().includes(q)
      );
    }

    if (this.locationFilter.trim()) {
      const loc = this.locationFilter.toLowerCase();
      result = result.filter((j) => j.location?.toLowerCase().includes(loc));
    }

    if (this.categoryFilter) {
      result = result.filter((j) => j.category === this.categoryFilter);
    }

    if (this.experienceFilter) {
      result = result.filter((j) => j.experienceLevel === this.experienceFilter);
    }

    if (this.workTypeFilter) {
      result = result.filter((j) => j.workType === this.workTypeFilter);
    }

    if (this.remoteOnly) {
      result = result.filter((j) => j.remote === true);
    }

    switch (this.sortBy) {
      case 'recent':
        result.sort(
          (a, b) => new Date(b.postedDate ?? 0).getTime() - new Date(a.postedDate ?? 0).getTime()
        );
        break;
      case 'salary-high':
        result.sort((a, b) => (b.salaryMax ?? 0) - (a.salaryMax ?? 0));
        break;
      case 'salary-low':
        result.sort((a, b) => (a.salaryMin ?? 0) - (b.salaryMin ?? 0));
        break;
      case 'company':
        result.sort((a, b) => (a.companyName ?? '').localeCompare(b.companyName ?? ''));
        break;
    }

    this.filteredJobs = result;
    this.totalPages = Math.max(1, Math.ceil(result.length / this.jobsPerPage));
    this.currentPage = 1;
    this.updatePage();
  }

  private updatePage(): void {
    const start = (this.currentPage - 1) * this.jobsPerPage;
    this.paginatedJobs = this.filteredJobs.slice(start, start + this.jobsPerPage);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.updatePage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.locationFilter = '';
    this.categoryFilter = '';
    this.experienceFilter = '';
    this.workTypeFilter = '';
    this.remoteOnly = false;
    this.sortBy = 'recent';
    this.applyFilters();
  }

  isJobSaved(jobId: number): boolean {
    return this.savedJobIds.has(jobId);
  }

  isJobApplied(jobId: number): boolean {
    return this.appliedJobIds.has(jobId);
  }

  toggleSave(job: CompanyJobSummary): void {
    const user = this.authService.getCurrentUser();
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }

    if (user.role !== 'ROLE_JOB_SEEKER') {
      this.setToastError('Only job seekers can save jobs.');
      return;
    }

    if (this.isJobSaved(job.id)) {
      this.userService
        .unsaveJob(job.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.savedJobIds.delete(job.id);
            this.setSuccessToast('Job removed from saved list.');
          },
          error: () => { this.setToastError('Failed to unsave job. Please try again.'); }
        });
    } else {
      this.userService
        .saveJob(job.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.savedJobIds.add(job.id);
            this.setSuccessToast('Job saved successfully!');
          },
          error: (err: HttpErrorResponse) => {
            this.setToastError(
              err?.error?.errorMessage || 'Failed to save job. Please try again.'
            );
          }
        });
    }
  }

  openApplyModal(job: CompanyJobSummary): void {
    const user = this.authService.getCurrentUser();
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }
    if (user.role !== 'ROLE_JOB_SEEKER') {
      this.setToastError('Only job seekers can apply for jobs.');
      return;
    }
    if (this.isJobApplied(job.id)) {
      this.setToastError('You have already applied for this job.');
      return;
    }
    this.pendingApplyJob = job;
    this.coverLetter = '';
    this.showApplyModal = true;
  }

  confirmApply(): void {
    if (!this.pendingApplyJob) return;
    this.isApplying = true;

    const payload: JobApplicationRequestDto = {
      jobId: this.pendingApplyJob.id,
      coverLetter: this.coverLetter.trim() || undefined
    };

    this.userService
      .applyForJob(payload)
      .pipe(
        finalize(() => { this.isApplying = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (app: JobApplicationResponseDto) => {
          this.appliedJobIds.add(app.job?.id ?? this.pendingApplyJob!.id);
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
    this.pendingApplyJob = null;
    this.coverLetter = '';
  }

  openWithdrawModal(jobId: number): void {
    this.pendingWithdrawJobId = jobId;
    this.showWithdrawModal = true;
  }

  confirmWithdraw(): void {
    if (this.pendingWithdrawJobId == null) return;
    this.isWithdrawing = true;

    this.userService
      .withdrawApplication(this.pendingWithdrawJobId)
      .pipe(
        finalize(() => { this.isWithdrawing = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          this.appliedJobIds.delete(this.pendingWithdrawJobId!);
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

  closeWithdrawModal(): void {
    this.showWithdrawModal = false;
    this.pendingWithdrawJobId = null;
  }

  formatSalary(min?: number, max?: number, currency = 'USD'): string {
    if (!Number.isFinite(min) || !Number.isFinite(max)) return 'N/A';
    return `${currency} ${((min ?? 0) / 1000).toFixed(0)}k – ${((max ?? 0) / 1000).toFixed(0)}k`;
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

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const start = Math.max(1, this.currentPage - 2);
    const end = Math.min(this.totalPages, this.currentPage + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }

  trackById(_: number, job: CompanyJobSummary): number {
    return job.id;
  }

  hideLogoAndShowFallback(event: Event, job: CompanyJobSummary): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    // Mark no logo so the fallback letter renders
    job.companyLogo = undefined;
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
