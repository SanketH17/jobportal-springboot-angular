import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { CompanyAdminDto, CompanyAdminRequestDto } from '../../../core/models/company.model';
import { CompanyService } from '../../../core/services/company.service';

@Component({
  selector: 'app-company-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './company-management.component.html',
  styleUrls: ['./company-management.component.css']
})
export class CompanyManagementComponent implements OnInit, OnDestroy {
  companies: CompanyAdminDto[] = [];
  isLoading = false;
  isSaving = false;
  isAddingNew = false;
  editingCompanyId: number | null = null;
  errorMessage = '';
  successMessage = '';
  deleteConfirmation: CompanyAdminDto | null = null;
  currentYear = new Date().getFullYear();

  form: FormGroup;

  private successTimeoutId: number | null = null;
  private errorTimeoutId: number | null = null;

  constructor(private fb: FormBuilder, private companyService: CompanyService) {
    this.form = this.fb.group({
      name: ['', [Validators.required]],
      logo: [''],
      industry: [''],
      size: [''],
      rating: [''],
      locations: [''],
      founded: [''],
      description: [''],
      employees: [''],
      website: ['']
    });
  }

  ngOnInit(): void {
    this.loadCompanies();
  }

  ngOnDestroy(): void {
    if (this.successTimeoutId) {
      window.clearTimeout(this.successTimeoutId);
    }
    if (this.errorTimeoutId) {
      window.clearTimeout(this.errorTimeoutId);
    }
  }

  loadCompanies(): void {
    this.isLoading = true;

    this.companyService.getAdminCompanies().subscribe({
      next: (companies) => {
        this.companies = companies ?? [];
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        this.setErrorMessage(error?.error?.message || 'Failed to load companies');
      }
    });
  }

  handleAddNew(): void {
    this.isAddingNew = true;
    this.editingCompanyId = null;
    this.resetForm();
  }

  handleEdit(company: CompanyAdminDto): void {
    this.editingCompanyId = company.id;
    this.isAddingNew = false;

    this.form.reset({
      name: company.name ?? '',
      logo: company.logo ?? '',
      industry: company.industry ?? '',
      size: company.size ?? '',
      rating: company.rating ?? '',
      locations: company.locations ?? '',
      founded: company.founded ?? '',
      description: company.description ?? '',
      employees: company.employees ?? '',
      website: company.website ?? ''
    });

    this.errorMessage = '';
    this.successMessage = '';
  }

  handleCancel(): void {
    this.editingCompanyId = null;
    this.isAddingNew = false;
    this.resetForm();
    this.errorMessage = '';
  }

  handleDeleteClick(company: CompanyAdminDto): void {
    this.deleteConfirmation = company;
  }

  cancelDelete(): void {
    this.deleteConfirmation = null;
  }

  confirmDelete(): void {
    if (!this.deleteConfirmation) {
      return;
    }

    this.companyService.deleteAdminCompany(this.deleteConfirmation.id).subscribe({
      next: () => {
        this.setSuccessMessage('Company deleted successfully', 3000);
        this.deleteConfirmation = null;
        this.loadCompanies();
      },
      error: (error: HttpErrorResponse) => {
        this.setErrorMessage(error?.error?.message || 'Failed to delete company');
        this.deleteConfirmation = null;
      }
    });
  }

  submitCompany(companyId: number | null): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.buildPayload();
    this.isSaving = true;

    let request$: Observable<unknown>;

    if (companyId) {
      request$ = this.companyService.updateAdminCompany(companyId, payload);
    } else {
      request$ = this.companyService.createAdminCompany(payload);
    }

    request$
      .pipe(finalize(() => {
        this.isSaving = false;
      }))
      .subscribe({
        next: () => {
          this.setSuccessMessage(companyId ? 'Company updated successfully' : 'Company created successfully', 3000);
          this.resetForm();
          this.editingCompanyId = null;
          this.isAddingNew = false;
          this.loadCompanies();
        },
        error: (error: HttpErrorResponse) => {
          this.setErrorMessage(error?.error?.message || 'Failed to save company', true);
        }
      });
  }

  private buildPayload(): CompanyAdminRequestDto {
    const formValue = this.form.value;

    return {
      name: formValue.name ?? '',
      logo: formValue.logo ?? '',
      industry: formValue.industry ?? '',
      size: formValue.size ?? '',
      rating: this.parseNumber(formValue.rating, 'float'),
      locations: formValue.locations ?? '',
      founded: this.parseNumber(formValue.founded, 'int'),
      description: formValue.description ?? '',
      employees: this.parseNumber(formValue.employees, 'int'),
      website: formValue.website ?? ''
    };
  }

  private parseNumber(value: unknown, type: 'float' | 'int'): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    const parsed = type === 'float'
      ? Number.parseFloat(String(value))
      : Number.parseInt(String(value), 10);

    return Number.isNaN(parsed) ? null : parsed;
  }

  private resetForm(): void {
    this.form.reset({
      name: '',
      logo: '',
      industry: '',
      size: '',
      rating: '',
      locations: '',
      founded: '',
      description: '',
      employees: '',
      website: ''
    });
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
