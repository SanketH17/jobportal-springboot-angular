import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

import {
  ContactAdminMessage,
  ContactPage,
  ContactQueryParams
} from '../../../core/models/contact.model';
import { AuthService } from '../../../core/services/auth.service';
import { ContactService } from '../../../core/services/contact.service';

@Component({
  selector: 'app-contact-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './contact-list.component.html',
  styleUrls: ['./contact-list.component.css']
})
export class ContactListComponent implements OnInit, OnDestroy {
  readonly pageSizeOptions = [5, 10, 25, 50, 100];
  readonly skeletonRows = Array.from({ length: 6 });

  messages: ContactAdminMessage[] = [];
  pageNumbers: number[] = [];

  isLoading = true;
  isClosing = false;

  errorMessage = '';
  successMessage = '';

  expandedMessageId: number | null = null;
  showConfirmModal = false;
  messageToClose: ContactAdminMessage | null = null;

  sortBy = 'createdAt';
  sortDir: 'asc' | 'desc' = 'asc';
  pageNumber = 0;
  pageSize = 10;
  totalPages = 0;
  totalElements = 0;

  private readonly destroy$ = new Subject<void>();
  private successTimeoutId: number | null = null;
  private errorTimeoutId: number | null = null;

  constructor(
    private contactService: ContactService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadMessages();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    if (this.successTimeoutId) {
      window.clearTimeout(this.successTimeoutId);
    }

    if (this.errorTimeoutId) {
      window.clearTimeout(this.errorTimeoutId);
    }
  }

  loadMessages(): void {
    const token = this.authService.getToken();
    if (!token) {
      this.messages = [];
      this.totalPages = 0;
      this.totalElements = 0;
      this.updatePageNumbers();
      this.isLoading = false;
      this.setErrorMessage('You are not authenticated. Please login again.', false);
      return;
    }

    this.isLoading = true;

    const params: ContactQueryParams = {
      pageNumber: this.pageNumber,
      pageSize: this.pageSize,
      sortBy: this.sortBy,
      sortDir: this.sortDir
    };

    this.contactService
      .getPaged(params.pageNumber, params.pageSize, params.sortBy, params.sortDir)
      .pipe(
        finalize(() => {
          this.isLoading = false;
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (page) => {
          const pageData = page as ContactPage<ContactAdminMessage>;
          const content = Array.isArray(pageData?.content) ? pageData.content : [];

          this.messages = content;
          this.totalElements = Number.isFinite(pageData?.totalElements)
            ? pageData.totalElements
            : content.length;
          this.totalPages = Number.isFinite(pageData?.totalPages) ? pageData.totalPages : 0;
          this.updatePageNumbers();
          this.errorMessage = '';
        },
        error: (error: HttpErrorResponse) => {
          this.messages = [];
          this.totalPages = 0;
          this.totalElements = 0;
          this.updatePageNumbers();
          this.handleError(error);
        }
      });
  }

  handleSortChange(value: string): void {
    if (this.sortBy === value) {
      return;
    }

    this.sortBy = value;
    this.pageNumber = 0;
    this.loadMessages();
  }

  handleSortDirChange(value: 'asc' | 'desc'): void {
    if (this.sortDir === value) {
      return;
    }

    this.sortDir = value;
    this.pageNumber = 0;
    this.loadMessages();
  }

  handlePageSizeChange(value: string): void {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed) || parsed === this.pageSize) {
      return;
    }

    this.pageSize = parsed;
    this.pageNumber = 0;
    this.loadMessages();
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages || page === this.pageNumber) {
      return;
    }

    this.pageNumber = page;
    this.loadMessages();
  }

  toggleRow(message: ContactAdminMessage): void {
    this.expandedMessageId = this.expandedMessageId === message.id ? null : message.id;
  }

  openCloseConfirm(message: ContactAdminMessage, event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }

    this.messageToClose = message;
    this.showConfirmModal = true;
  }

  cancelClose(): void {
    this.showConfirmModal = false;
    this.messageToClose = null;
  }

  confirmClose(): void {
    if (!this.messageToClose || this.isClosing) {
      return;
    }

    this.isClosing = true;
    const closingId = this.messageToClose.id;

    this.contactService
      .closeMessage(closingId)
      .pipe(
        finalize(() => {
          this.isClosing = false;
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          this.setSuccessMessage('Message has been successfully closed.', 5000);
          this.errorMessage = '';
          this.showConfirmModal = false;
          this.messageToClose = null;

          if (this.expandedMessageId === closingId) {
            this.expandedMessageId = null;
          }

          this.loadMessages();
        },
        error: (error: HttpErrorResponse) => {
          this.handleError(error, true);
          this.showConfirmModal = false;
          this.messageToClose = null;
        }
      });
  }

  canClose(message: ContactAdminMessage): boolean {
    const status = (message.status || '').toUpperCase();
    return status === 'OPEN' || status === 'NEW';
  }

  formatDate(dateString?: string): string {
    if (!dateString) {
      return 'N/A';
    }

    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
      return 'N/A';
    }

    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getStatusClass(status?: string): string {
    const normalized = (status || '').toUpperCase();
    if (normalized === 'OPEN' || normalized === 'NEW') {
      return 'status-pill--open';
    }
    if (normalized === 'IN_PROGRESS') {
      return 'status-pill--progress';
    }
    if (normalized === 'RESOLVED' || normalized === 'CLOSED') {
      return 'status-pill--closed';
    }
    return 'status-pill--default';
  }

  trackById(index: number, message: ContactAdminMessage): number {
    return message.id ?? index;
  }

  private updatePageNumbers(): void {
    const maxPagesToShow = 5;

    if (this.totalPages <= 0) {
      this.pageNumbers = [];
      return;
    }

    let startPage = Math.max(0, this.pageNumber - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(this.totalPages - 1, startPage + maxPagesToShow - 1);

    if (endPage - startPage < maxPagesToShow - 1) {
      startPage = Math.max(0, endPage - maxPagesToShow + 1);
    }

    this.pageNumbers = Array.from(
      { length: endPage - startPage + 1 },
      (_, index) => startPage + index
    );
  }

  private handleError(error: HttpErrorResponse, isCloseAction = false): void {
    const response = error?.error;

    if (typeof response === 'string' && response.includes('<!DOCTYPE html>')) {
      this.authService.clearSession();
      this.setErrorMessage('Authentication failed. Please login again.', false);
      return;
    }

    if (error.status === 401) {
      this.authService.clearSession();
      this.setErrorMessage('Authentication failed. Please login again.', false);
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/admin/contacts' } });
      return;
    }

    if (error.status === 403) {
      this.setErrorMessage('Access forbidden. Admin permissions required.');
      return;
    }

    if (isCloseAction) {
      this.setErrorMessage('Failed to close message. Please try again.');
      return;
    }

    this.setErrorMessage(
      response?.message || response?.error || 'Failed to fetch contact messages. Please try again.'
    );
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
