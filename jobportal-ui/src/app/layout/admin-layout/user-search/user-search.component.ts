import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import { AdminUserSearchResponseDto } from '../../../core/models/auth.model';
import { CompanyAdminDto } from '../../../core/models/company.model';
import { CompanyService } from '../../../core/services/company.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-user-search',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './user-search.component.html',
  styleUrls: ['./user-search.component.css']
})
export class UserSearchComponent implements OnInit, OnDestroy {
  searchForm: FormGroup;

  isSearching = false;
  isElevating = false;
  isAssigning = false;

  searchedUser: AdminUserSearchResponseDto | null = null;
  companies: CompanyAdminDto[] = [];

  searchError = '';
  errorMessage = '';
  successMessage = '';

  private readonly destroy$ = new Subject<void>();
  private successTimeoutId: number | null = null;
  private errorTimeoutId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private companyService: CompanyService
  ) {
    this.searchForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      selectedCompanyId: ['']
    });
  }

  ngOnInit(): void {
    this.companyService.getAdminCompanies().pipe(takeUntil(this.destroy$)).subscribe({
      next: (companies) => { this.companies = companies ?? []; },
      error: () => { /* companies list is optional for search, silently ignore */ }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
  }

  searchUser(): void {
    this.searchError = '';
    this.searchedUser = null;
    this.errorMessage = '';
    this.successMessage = '';
    this.searchForm.get('selectedCompanyId')?.reset('');

    if (this.searchForm.get('email')?.invalid) {
      this.searchForm.get('email')?.markAsTouched();
      return;
    }

    this.isSearching = true;

    this.userService
      .searchByEmail(this.searchForm.value.email.trim())
      .pipe(
        finalize(() => { this.isSearching = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (user) => {
          this.searchedUser = user;
          if (user.companyId) {
            this.searchForm.get('selectedCompanyId')?.setValue(String(user.companyId));
          }
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 404) {
            this.searchError = 'No user found with this email address.';
          } else {
            this.searchError =
              error?.error?.message ||
              (typeof error?.error === 'string' ? error.error : null) ||
              'Failed to search user. Please try again.';
          }
        }
      });
  }

  elevateToEmployer(): void {
    if (!this.searchedUser) return;
    this.errorMessage = '';
    this.successMessage = '';
    this.isElevating = true;

    this.userService
      .elevateToEmployer(this.searchedUser.userId)
      .pipe(
        finalize(() => { this.isElevating = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (updated) => {
          this.searchedUser = updated;
          this.setSuccessMessage(`Successfully elevated ${updated.name} to ROLE_EMPLOYER.`, 4000);
        },
        error: (error: HttpErrorResponse) => {
          this.setErrorMessage(
            error?.error?.message ||
            (typeof error?.error === 'string' ? error.error : null) ||
            'Failed to elevate user. Please try again.'
          );
        }
      });
  }

  assignCompany(): void {
    const companyIdStr = this.searchForm.value.selectedCompanyId;
    if (!this.searchedUser || !companyIdStr) {
      this.setErrorMessage('Please select a company first.');
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.isAssigning = true;

    this.userService
      .assignCompany(this.searchedUser.userId, Number(companyIdStr))
      .pipe(
        finalize(() => { this.isAssigning = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (updated) => {
          this.searchedUser = updated;
          this.setSuccessMessage(
            `Successfully assigned ${updated.companyName || 'company'} to ${updated.name}.`,
            4000
          );
        },
        error: (error: HttpErrorResponse) => {
          this.setErrorMessage(
            error?.error?.message ||
            (typeof error?.error === 'string' ? error.error : null) ||
            'Failed to assign company. Please try again.'
          );
        }
      });
  }

  getRoleClass(role?: string): string {
    if (role === 'ROLE_EMPLOYER') return 'role-badge role-badge--employer';
    if (role === 'ROLE_ADMIN') return 'role-badge role-badge--admin';
    return 'role-badge role-badge--seeker';
  }

  formatDate(dateString?: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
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
