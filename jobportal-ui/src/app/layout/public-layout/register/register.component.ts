import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs/operators';

import { AuthService } from '../../../core/services/auth.service';
import { RegisterRequestDto } from '../../../core/models/auth.model';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  fieldErrors: Partial<Record<keyof RegisterRequestDto, string>> = {};

  form: FormGroup;

  constructor(private fb: FormBuilder, private authService: AuthService) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(30)]],
      email: ['', [Validators.required, Validators.email]],
      mobileNumber: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(20)]]
    });
  }

  get nameCtrl(): FormControl {
    return this.form.get('name') as FormControl;
  }

  get emailCtrl(): FormControl {
    return this.form.get('email') as FormControl;
  }

  get mobileNumberCtrl(): FormControl {
    return this.form.get('mobileNumber') as FormControl;
  }

  get passwordCtrl(): FormControl {
    return this.form.get('password') as FormControl;
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.fieldErrors = {};

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    const payload: RegisterRequestDto = {
      name: this.form.value.name ?? '',
      email: this.form.value.email ?? '',
      mobileNumber: this.form.value.mobileNumber ?? '',
      password: this.form.value.password ?? ''
    };

    this.authService
      .register(payload)
      .pipe(finalize(() => {
        this.isLoading = false;
      }))
      .subscribe({
        next: (message) => {
          this.successMessage = message || 'User registered successfully.';
          this.form.reset();
        },
        error: (error: HttpErrorResponse) => {
          this.handleError(error);
        }
      });
  }

  private handleError(error: HttpErrorResponse): void {
    const response = error?.error;

    if (response && typeof response === 'object') {
      this.fieldErrors = response as Partial<Record<keyof RegisterRequestDto, string>>;
      return;
    }

    this.errorMessage = 'Registration failed. Please try again.';
  }

}
