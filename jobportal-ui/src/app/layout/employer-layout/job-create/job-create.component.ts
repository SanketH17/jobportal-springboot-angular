import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';

import { JobCreateRequestDto } from '../../../core/models/job.model';
import { JobService } from '../../../core/services/job.service';

@Component({
  selector: 'app-job-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './job-create.component.html',
  styleUrls: ['./job-create.component.css']
})
export class JobCreateComponent {
  isSubmitting = false;
  hasSubmitted = false;
  errorMessage = '';
  fieldErrors: Partial<Record<keyof JobCreateRequestDto, string>> = {};

  readonly jobTypes = ['Full-time', 'Part-time', 'Contract', 'Internship'];
  readonly workTypes = ['Remote', 'Hybrid', 'On-site'];
  readonly categories = ['Technology', 'Marketing', 'Sales', 'Design', 'Finance', 'Operations', 'Other'];
  readonly experienceLevels = ['Entry-level', 'Mid-level', 'Senior-level', 'Executive'];
  readonly currencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR'];
  readonly salaryPeriods = ['year', 'month', 'hour'];
  readonly minDate = new Date().toISOString().split('T')[0];

  form: FormGroup;

  constructor(private fb: FormBuilder, private jobService: JobService, private router: Router) {
    this.form = this.fb.group(
      {
        title: ['', [Validators.required]],
        description: ['', [Validators.required]],
        location: ['', [Validators.required]],
        jobType: ['Full-time', [Validators.required]],
        workType: ['On-site', [Validators.required]],
        category: ['Technology', [Validators.required]],
        experienceLevel: ['Mid-level', [Validators.required]],
        salaryMin: [null, [Validators.required, Validators.min(1000)]],
        salaryMax: [null, [Validators.required, Validators.min(1000)]],
        salaryCurrency: ['USD', [Validators.required]],
        salaryPeriod: ['year', [Validators.required]],
        applicationDeadline: [''],
        featured: [false],
        urgent: [false],
        remote: [false],
        requirements: this.fb.array([''], [this.atLeastOneNonEmptyValidator]),
        benefits: this.fb.array([''], [this.atLeastOneNonEmptyValidator])
      },
      { validators: [this.salaryRangeValidator] }
    );
  }

  get titleCtrl(): FormControl {
    return this.form.get('title') as FormControl;
  }

  get descriptionCtrl(): FormControl {
    return this.form.get('description') as FormControl;
  }

  get locationCtrl(): FormControl {
    return this.form.get('location') as FormControl;
  }

  get salaryMinCtrl(): FormControl {
    return this.form.get('salaryMin') as FormControl;
  }

  get salaryMaxCtrl(): FormControl {
    return this.form.get('salaryMax') as FormControl;
  }

  get requirementsCtrl(): FormArray {
    return this.form.get('requirements') as FormArray;
  }

  get benefitsCtrl(): FormArray {
    return this.form.get('benefits') as FormArray;
  }

  addRequirement(): void {
    this.requirementsCtrl.push(this.fb.control(''));
  }

  removeRequirement(index: number): void {
    if (this.requirementsCtrl.length <= 1) {
      return;
    }

    this.requirementsCtrl.removeAt(index);
  }

  addBenefit(): void {
    this.benefitsCtrl.push(this.fb.control(''));
  }

  removeBenefit(index: number): void {
    if (this.benefitsCtrl.length <= 1) {
      return;
    }

    this.benefitsCtrl.removeAt(index);
  }

  submit(): void {
    this.hasSubmitted = true;
    this.errorMessage = '';
    this.fieldErrors = {};

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;

    const requirementsList = (this.requirementsCtrl.value as string[]).filter((item) => item?.trim());
    const benefitsList = (this.benefitsCtrl.value as string[]).filter((item) => item?.trim());

    const payload: JobCreateRequestDto = {
      title: this.titleCtrl.value ?? '',
      description: this.descriptionCtrl.value ?? '',
      location: this.locationCtrl.value ?? '',
      jobType: this.form.value.jobType ?? 'Full-time',
      workType: this.form.value.workType ?? 'On-site',
      category: this.form.value.category ?? 'Technology',
      experienceLevel: this.form.value.experienceLevel ?? 'Mid-level',
      salaryMin: Number(this.salaryMinCtrl.value),
      salaryMax: Number(this.salaryMaxCtrl.value),
      salaryCurrency: this.form.value.salaryCurrency ?? 'USD',
      salaryPeriod: this.form.value.salaryPeriod ?? 'year',
      requirements: requirementsList.length > 0 ? JSON.stringify(requirementsList) : null,
      benefits: benefitsList.length > 0 ? JSON.stringify(benefitsList) : null,
      applicationDeadline: this.form.value.applicationDeadline
        ? new Date(this.form.value.applicationDeadline).toISOString()
        : null,
      remote: this.form.value.workType === 'Remote' || !!this.form.value.remote,
      featured: !!this.form.value.featured,
      urgent: !!this.form.value.urgent,
      status: 'ACTIVE'
    };

    this.jobService
      .createJob(payload)
      .pipe(
        finalize(() => {
          this.isSubmitting = false;
        })
      )
      .subscribe({
        next: () => {
          this.router.navigate(['/employer/jobs'], {
            state: { message: 'Job posted successfully!', type: 'success' }
          });
        },
        error: (error: HttpErrorResponse) => {
          this.handleError(error);
        }
      });
  }

  cancel(): void {
    this.router.navigate(['/employer/jobs']);
  }

  private salaryRangeValidator(group: AbstractControl): { salaryRange: boolean } | null {
    const min = Number(group.get('salaryMin')?.value);
    const max = Number(group.get('salaryMax')?.value);

    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return null;
    }

    if (max <= min) {
      return { salaryRange: true };
    }

    return null;
  }

  private atLeastOneNonEmptyValidator(control: AbstractControl): { required: boolean } | null {
    const values = (control.value as string[] | null) ?? [];
    const hasValue = values.some((item) => item && item.trim());
    return hasValue ? null : { required: true };
  }

  private handleError(error: HttpErrorResponse): void {
    const response = error?.error;

    if (response && typeof response === 'object' && !Array.isArray(response)) {
      this.fieldErrors = response as Partial<Record<keyof JobCreateRequestDto, string>>;
      return;
    }   

    this.errorMessage = response?.message || response?.error || 'Failed to post job. Please try again.';
  }
}
