import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs/operators';

import { AuthService } from '../../../core/services/auth.service';
import { LoginResponseDto } from '../../../core/models/auth.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  showDemoCredentials = false;

  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.form = this.fb.group({
      username: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]]
    });
  }

  get usernameCtrl(): FormControl {
    return this.form.get('username') as FormControl;
  }

  get passwordCtrl(): FormControl {
    return this.form.get('password') as FormControl;
  }

  fillDemoCredentials(type: 'employer' | 'jobSeeker' | 'admin'): void {
    if (type === 'employer') {
      this.form.patchValue({
        username: 'sanjana@gmail.com',
        password: 'EazyBytes@1803'
      });
      return;
    }

    if (type === 'admin') {
      this.form.patchValue({
        username: 'admin@gmail.com',
        password: 'EazyBytes@1803'
      });
      return;
    }

    this.form.patchValue({
      username: 'john@gmail.com',
      password: 'EazyBytes@1803'
    });
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    this.authService
      .login({
        username: this.form.value.username ?? '',
        password: this.form.value.password ?? ''
      })
      .pipe(finalize(() => {
        this.isLoading = false;
      }))
      .subscribe({
        next: (response) => {
          this.handleLoginResponse(response);
        },
        error: (error: HttpErrorResponse) => {
          const serverMessage = error?.error?.message || error?.error?.error;
          this.errorMessage = serverMessage || 'Login failed. Please try again.';
        }
      });
  }

  private handleLoginResponse(response: LoginResponseDto): void {
    if (response?.jwtToken && response.user) {
      this.successMessage = 'Login successful.';

      // Honor an explicit returnUrl (e.g. from auth guard) first
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
      if (returnUrl) {
        this.router.navigateByUrl(returnUrl, { replaceUrl: true });
        return;
      }

      // Role-based default landing page
      const role = response.user.role;
      if (role === 'ROLE_EMPLOYER') {
        this.router.navigateByUrl('/employer/jobs', { replaceUrl: true });
      } else if (role === 'ROLE_ADMIN') {
        this.router.navigateByUrl('/admin/companies', { replaceUrl: true });
      } else {
        this.router.navigateByUrl('/jobs', { replaceUrl: true });
      }
      return;
    }

    this.errorMessage = response?.message || 'Invalid username or password.';
  }
}
