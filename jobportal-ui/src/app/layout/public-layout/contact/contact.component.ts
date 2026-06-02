import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs/operators';

import { ContactService } from '../../../core/services/contact.service';
import { ContactRequestDto, ContactUserType } from '../../../core/models/contact.model';

@Component({
  selector: 'app-contact-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.css']
})
export class ContactFormComponent {
  isLoading = false;
  fieldErrors: Partial<Record<keyof ContactRequestDto, string>> = {};

  toast: { message: string; type: 'success' | 'error'; visible: boolean } = {
    message: '',
    type: 'success',
    visible: false
  };
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  private showToast(message: string, type: 'success' | 'error'): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toast = { message, type, visible: true };
    this.toastTimer = setTimeout(() => {
      this.toast = { ...this.toast, visible: false };
    }, 4000);
  }

  dismissToast(): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toast = { ...this.toast, visible: false };
  }

  form: FormGroup;

  userTypes: { value: ContactUserType; label: string }[] = [
    { value: 'Job Seeker', label: 'Job Seeker' },
    { value: 'Employer', label: 'Employer' },
    { value: 'Other', label: 'Other' }
  ];

  subjectOptions = [
    'Technical Issue',
    'Account Problem',
    'Employer Onboarding',
    'Job Posting Issue',
    'Application Question',
    'Feature Request',
    'General Inquiry',
    'Other'
  ];

  constructor(private fb: FormBuilder, private contactService: ContactService) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(30)]],
      email: ['', [Validators.required, Validators.email]],
      userType: ['Job Seeker', [Validators.required]],
      subject: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(150)]],
      message: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]]
    });
  }

  get nameCtrl(): FormControl {
    return this.form.get('name') as FormControl;
  }

  get emailCtrl(): FormControl {
    return this.form.get('email') as FormControl;
  }

  get userTypeCtrl(): FormControl {
    return this.form.get('userType') as FormControl;
  }

  get subjectCtrl(): FormControl {
    return this.form.get('subject') as FormControl;
  }

  get messageCtrl(): FormControl {
    return this.form.get('message') as FormControl;
  }

  onSubmit(): void {
    this.fieldErrors = {};

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    const payload: ContactRequestDto = {
      name: this.form.value.name ?? '',
      email: this.form.value.email ?? '',
      userType: this.form.value.userType as ContactUserType,
      subject: this.form.value.subject ?? '',
      message: this.form.value.message ?? ''
    };

    this.contactService
      .sendMessage(payload)
      .pipe(finalize(() => {
        this.isLoading = false;
      }))
      .subscribe({
        next: (message) => {
          this.showToast(message || 'Your message has been sent successfully!', 'success');
          this.form.reset({
            name: '',
            email: '',
            userType: 'Job Seeker',
            subject: '',
            message: ''
          });
        },
        error: (error: HttpErrorResponse) => {
          this.handleError(error);
        }
      });
  }

  private handleError(error: HttpErrorResponse): void {
    const response = error?.error;

    if (response && typeof response === 'object' && !Array.isArray(response)) {
      this.fieldErrors = response as Partial<Record<keyof ContactRequestDto, string>>;
      this.showToast('Please fix the highlighted fields and try again.', 'error');
      return;
    }

    if (typeof response === 'string') {
      this.showToast(response, 'error');
      return;
    }

    this.showToast(response?.message || response?.error || 'Unable to send your message right now.', 'error');
  }
}
