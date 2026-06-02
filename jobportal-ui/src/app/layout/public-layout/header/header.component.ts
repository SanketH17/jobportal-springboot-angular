import { CommonModule } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { finalize, map } from 'rxjs/operators';

import { AuthUserDto } from '../../../core/models/auth.model';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  readonly themeService = inject(ThemeService);

  readonly currentUser$ = this.authService.currentUser$;
  readonly isAdmin$ = this.currentUser$.pipe(
    map((user: AuthUserDto | null) => user?.role === 'ROLE_ADMIN')
  );
  readonly isEmployer$ = this.currentUser$.pipe(
    map((user: AuthUserDto | null) => user?.role === 'ROLE_EMPLOYER')
  );
  readonly isJobSeeker$ = this.authService.isJobSeeker$;

  isLoggingOut = false;
  isMobileMenuOpen = false;
  showUserDropdown = false;

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
    this.showUserDropdown = false;
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
  }

  toggleDropdown(): void {
    this.showUserDropdown = !this.showUserDropdown;
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.showUserDropdown = false;
  }

  getRoleLabel(role: string): string {
    const labels: Record<string, string> = {
      'ROLE_ADMIN': 'Admin',
      'ROLE_EMPLOYER': 'Employer',
      'ROLE_JOB_SEEKER': 'Job Seeker'
    };
    return labels[role] ?? role;
  }

  logout(): void {
    if (this.isLoggingOut) {
      return;
    }

    this.isLoggingOut = true;
    this.showUserDropdown = false;
    this.isMobileMenuOpen = false;

    this.authService
      .logout()
      .pipe(finalize(() => {
        this.isLoggingOut = false;
      }))
      .subscribe({
        next: () => {
          this.router.navigateByUrl('/login', { replaceUrl: true });
        },
        error: () => {
          this.router.navigateByUrl('/login', { replaceUrl: true });
        }
      });
  }
}
