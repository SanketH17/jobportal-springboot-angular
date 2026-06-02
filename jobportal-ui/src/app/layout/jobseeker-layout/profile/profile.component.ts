import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import { JobSeekerProfileDto, JobSeekerProfileUpdateDto } from '../../../core/models/job.model';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit, OnDestroy {
  profileForm!: FormGroup;
  isLoading = true;
  isSaving = false;

  profilePictureUrl: string | null = null;
  hasResume = false;

  selectedPictureFile: File | null = null;
  selectedResumeFile: File | null = null;

  picturePreviewUrl: string | null = null;

  successMessage = '';
  errorMessage = '';
  private successTimeoutId: number | null = null;
  private errorTimeoutId: number | null = null;

  private readonly destroy$ = new Subject<void>();

  readonly experienceLevels = [
    'ENTRY_LEVEL',
    'MID_LEVEL',
    'SENIOR_LEVEL',
    'DIRECTOR',
    'EXECUTIVE'
  ];

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    readonly authService: AuthService
  ) {}

  ngOnInit(): void {
    this.profileForm = this.fb.group({
      jobTitle: ['', Validators.required],
      location: ['', Validators.required],
      experienceLevel: ['', Validators.required],
      professionalBio: ['', Validators.required],
      portfolioWebsite: ['']
    });

    this.loadProfile();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
    if (this.picturePreviewUrl) URL.revokeObjectURL(this.picturePreviewUrl);
    if (this.profilePictureUrl) URL.revokeObjectURL(this.profilePictureUrl);
  }

  private loadProfile(): void {
    this.isLoading = true;
    this.userService
      .getProfile()
      .pipe(
        finalize(() => { this.isLoading = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (profile: JobSeekerProfileDto) => {
          if (profile?.id) {
            this.profileForm.patchValue({
              jobTitle: profile.jobTitle || '',
              location: profile.location || '',
              experienceLevel: profile.experienceLevel || '',
              professionalBio: profile.professionalBio || '',
              portfolioWebsite: profile.portfolioWebsite || ''
            });
            this.hasResume = !!profile.resumeName;

            if (profile.profilePictureName) {
              this.loadProfilePicture();
            }
          }
        },
        error: (err: HttpErrorResponse) => {
          if (err.status !== 404) {
            this.setToastError('Could not load profile data.');
          }
        }
      });
  }

  private loadProfilePicture(): void {
    this.userService
      .getProfilePicture()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob: Blob) => {
          if (this.profilePictureUrl) URL.revokeObjectURL(this.profilePictureUrl);
          this.profilePictureUrl = URL.createObjectURL(blob);
        },
        error: () => { /* silently ignore */ }
      });
  }

  onPictureChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.setToastError('Please upload a valid image file (JPG, PNG, etc.)');
      input.value = '';
      return;
    }

    this.selectedPictureFile = file;
    if (this.picturePreviewUrl) URL.revokeObjectURL(this.picturePreviewUrl);
    this.picturePreviewUrl = URL.createObjectURL(file);
  }

  onResumeChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      this.setToastError('Please upload a PDF file for your resume.');
      input.value = '';
      return;
    }

    this.selectedResumeFile = file;
  }

  removePicture(): void {
    this.selectedPictureFile = null;
    if (this.picturePreviewUrl) URL.revokeObjectURL(this.picturePreviewUrl);
    this.picturePreviewUrl = null;
    this.profilePictureUrl = null;
  }

  removeResume(): void {
    this.selectedResumeFile = null;
    this.hasResume = false;
  }

  downloadResume(): void {
    this.userService
      .getResume()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob: Blob) => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'resume.pdf';
          a.click();
          URL.revokeObjectURL(url);
        },
        error: () => { this.setToastError('Failed to download resume.'); }
      });
  }

  onSubmit(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.setToastError('Please fill in all required fields.');
      return;
    }

    this.isSaving = true;

    const profilePayload: JobSeekerProfileUpdateDto = {
      jobTitle: this.profileForm.value.jobTitle,
      location: this.profileForm.value.location,
      experienceLevel: this.profileForm.value.experienceLevel,
      professionalBio: this.profileForm.value.professionalBio,
      portfolioWebsite: this.profileForm.value.portfolioWebsite || undefined
    };

    const formData = new FormData();
    formData.append('profile', JSON.stringify(profilePayload));
    if (this.selectedPictureFile) formData.append('profilePicture', this.selectedPictureFile);
    if (this.selectedResumeFile) formData.append('resume', this.selectedResumeFile);

    this.userService
      .saveProfile(formData)
      .pipe(
        finalize(() => { this.isSaving = false; }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          this.selectedPictureFile = null;
          this.selectedResumeFile = null;
          this.setSuccessToast('Profile updated successfully!');
        },
        error: (err: HttpErrorResponse) => {
          this.setToastError(
            err?.error?.errorMessage ||
            (typeof err?.error === 'string' ? err.error : null) ||
            'Failed to save profile. Please try again.'
          );
        }
      });
  }

  isInvalid(field: string): boolean {
    const ctrl: AbstractControl | null = this.profileForm.get(field);
    return !!(ctrl && ctrl.invalid && ctrl.touched);
  }

  get currentPictureUrl(): string | null {
    return this.picturePreviewUrl ?? this.profilePictureUrl;
  }

  private setSuccessToast(msg: string, duration = 3000): void {
    this.successMessage = msg;
    this.errorMessage = '';
    if (this.successTimeoutId) window.clearTimeout(this.successTimeoutId);
    this.successTimeoutId = window.setTimeout(() => { this.successMessage = ''; }, duration);
  }

  private setToastError(msg: string, duration = 4000): void {
    this.errorMessage = msg;
    this.successMessage = '';
    if (this.errorTimeoutId) window.clearTimeout(this.errorTimeoutId);
    this.errorTimeoutId = window.setTimeout(() => { this.errorMessage = ''; }, duration);
  }
}
