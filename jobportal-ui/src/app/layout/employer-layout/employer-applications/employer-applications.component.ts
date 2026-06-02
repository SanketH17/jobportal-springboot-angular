import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import {
  APPLICATION_STATUS_OPTIONS,
  ApplicationStatus,
  EmployerJobApplicationDto,
  JobApplicationStatus
} from '../../../core/models/job.model';
import { AuthService } from '../../../core/services/auth.service';
import { JobService } from '../../../core/services/job.service';

@Component({
  selector: 'app-employer-applications',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  templateUrl: './employer-applications.component.html',
  styleUrls: ['./employer-applications.component.css']
})
export class EmployerApplicationsComponent implements OnInit, OnDestroy {
  readonly skeletonRows = Array.from({ length: 6 });
  readonly statusOptions = APPLICATION_STATUS_OPTIONS;

  applications: EmployerJobApplicationDto[] = [];
  jobId: number | null = null;

  isLoading = true;
  errorMessage = '';
  successMessage = '';

  // Edit modal state
  showEditModal = false;
  editingApplication: EmployerJobApplicationDto | null = null;
  isSaving = false;
  editForm: FormGroup;

  private readonly destroy$ = new Subject<void>();
  private successTimeoutId: number | null = null;
  private errorTimeoutId: number | null = null;

  constructor(
    private jobService: JobService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.editForm = this.fb.group({
      status: ['', [Validators.required]],
      notes: ['']
    });
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const jobIdParam = params.get('jobId');
      const parsedJobId = Number(jobIdParam);

      if (!jobIdParam || Number.isNaN(parsedJobId)) {
        this.jobId = null;
        this.applications = [];
        this.isLoading = false;
        this.setErrorMessage('Invalid job ID. Please select a valid job.', false);
        return;
      }

      if (this.jobId === parsedJobId && this.applications.length > 0) {
        return;
      }

      this.jobId = parsedJobId;
      this.loadApplications();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
  }

  loadApplications(): void {
    const token = this.authService.getToken();
    if (!token || !this.jobId) {
      this.applications = [];
      this.isLoading = false;
      this.setErrorMessage('You are not authenticated. Please login again.', false);
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.jobService
      .getApplications(this.jobId)
      .pipe(
        finalize(() => { this.isLoading = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (applications) => {
          this.applications = Array.isArray(applications) ? applications : [];
        },
        error: (error: HttpErrorResponse) => {
          this.applications = [];
          this.handleError(error);
        }
      });
  }

  openEditModal(application: EmployerJobApplicationDto): void {
    this.editingApplication = application;
    this.editForm.reset({
      status: application.status ?? '',
      notes: ''
    });
    this.showEditModal = true;
  }

  closeEditModal(): void {
    if (this.isSaving) return;
    this.showEditModal = false;
    this.editingApplication = null;
    this.editForm.reset();
  }

  submitEdit(): void {
    if (this.editForm.invalid || !this.editingApplication?.id || this.isSaving) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;

    const payload = {
      applicationId: this.editingApplication.id,
      status: this.editForm.value.status as ApplicationStatus,
      notes: (this.editForm.value.notes as string)?.trim() || undefined
    };

    this.jobService
      .updateApplication(payload)
      .pipe(
        finalize(() => { this.isSaving = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          // Update local row without re-fetching
          this.applications = this.applications.map((app) =>
            app.id === this.editingApplication!.id
              ? { ...app, status: payload.status }
              : app
          );
          this.closeEditModal();
          this.setSuccessMessage('Application updated successfully.', 3000);
        },
        error: (error: HttpErrorResponse) => {
          const msg =
            error?.error?.message ||
            (typeof error?.error === 'string' ? error.error : null) ||
            'Failed to update application. Please try again.';
          this.setErrorMessage(msg);
        }
      });
  }

  trackById(index: number, application: EmployerJobApplicationDto): number {
    return application.id ?? index;
  }

  getInitials(name?: string): string {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    const first = parts[0]?.charAt(0) ?? '';
    const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? '') : '';
    return `${first}${last}`.toUpperCase() || '?';
  }

  getApplicantTitle(application: EmployerJobApplicationDto): string {
    return application.userProfile?.jobTitle || 'Applicant';
  }

  getStatusLabel(status?: JobApplicationStatus): string {
    if (!status) return 'N/A';
    return String(status)
      .replace(/_/g, ' ')
      .split(' ')
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(' ');
  }

  getStatusClass(status?: JobApplicationStatus): string {
    const n = String(status || '').replace(/\s+/g, '_').toUpperCase();
    if (n === 'PENDING' || n === 'APPLIED') return 'status-pill status-pill--pending';
    if (n === 'IN_REVIEW') return 'status-pill status-pill--review';
    if (n === 'INTERVIEW') return 'status-pill status-pill--interview';
    if (n === 'HIRED') return 'status-pill status-pill--hired';
    if (n === 'REJECTED') return 'status-pill status-pill--rejected';
    return 'status-pill status-pill--default';
  }

  formatDate(dateString?: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'N/A';
    return date.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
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
    this.setErrorMessage(response?.message || response?.error || 'Failed to fetch applications. Please try again.');
  }

  private setSuccessMessage(message: string, autoClearMs?: number): void {
    this.successMessage = message;
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    if (autoClearMs) {
      this.successTimeoutId = window.setTimeout(() => { this.successMessage = ''; }, autoClearMs);
    }
  }

  private setErrorMessage(message: string, autoClear = true): void {
    this.errorMessage = message;
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
    if (autoClear) {
      this.errorTimeoutId = window.setTimeout(() => { this.errorMessage = ''; }, 5000);
    }
  }
}
