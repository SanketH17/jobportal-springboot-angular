import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { CompanyPublicDto } from '../../../core/models/company.model';
import { CompanyService } from '../../../core/services/company.service';

@Component({
  selector: 'app-companies',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './companies.component.html',
  styleUrl: './companies.component.css'
})
export class CompaniesComponent implements OnInit {
  companies: CompanyPublicDto[] = [];
  isLoading = false;
  errorMessage = '';

  searchTerm = '';
  sortBy: 'name' | 'jobs' = 'name';
  currentPage = 1;
  readonly pageSize = 12;
  readonly skeletonItems = Array(6);

  constructor(private companyService: CompanyService) {}

  ngOnInit(): void {
    this.loadCompanies();
  }

  loadCompanies(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.companyService.getPublicCompanies().subscribe({
      next: (companies) => {
        this.companies = companies ?? [];
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load companies right now.';
        this.isLoading = false;
      }
    });
  }

  get filteredCompanies(): CompanyPublicDto[] {
    let result = this.companies;

    if (this.searchTerm.trim()) {
      const term = this.searchTerm.trim().toLowerCase();
      result = result.filter(c => c.name.toLowerCase().includes(term));
    }

    if (this.sortBy === 'jobs') {
      result = [...result].sort((a, b) => b.jobs.length - a.jobs.length);
    } else {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredCompanies.length / this.pageSize));
  }

  get paginatedCompanies(): CompanyPublicDto[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredCompanies.slice(start, start + this.pageSize);
  }

  get pageNumbers(): number[] {
    const total = this.totalPages;
    const cur = this.currentPage;
    const pages: number[] = [];

    const start = Math.max(1, Math.min(cur - 2, total - 4));
    const end = Math.min(total, start + 4);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  get showingEnd(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredCompanies.length);
  }

  get showingStart(): number {
    return this.filteredCompanies.length === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1;
  }

  getCompanyLogo(company: CompanyPublicDto): string | null {
    return company.jobs.find(j => !!j.companyLogo)?.companyLogo ?? null;
  }

  getInitial(name: string): string {
    return name.charAt(0).toUpperCase();
  }

  onSearchChange(): void {
    this.currentPage = 1;
  }

  onSortChange(): void {
    this.currentPage = 1;
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.currentPage = 1;
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
  }

  trackById(_: number, company: CompanyPublicDto): number {
    return company.id;
  }
}
