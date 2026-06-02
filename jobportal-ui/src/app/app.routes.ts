import { Routes } from '@angular/router';
import { LoginComponent } from './layout/public-layout/login/login.component';
import { CompaniesComponent } from './layout/public-layout/companies/companies.component';
import { RegisterComponent } from './layout/public-layout/register/register.component';
import { ContactFormComponent } from './layout/public-layout/contact/contact.component';
import { JobsComponent } from './layout/public-layout/jobs/jobs.component';
import { JobDetailComponent } from './layout/public-layout/job-detail/job-detail.component';
import { CompanyManagementComponent } from './layout/admin-layout/company-management/company-management.component';
import { ContactListComponent } from './layout/admin-layout/contact-list/contact-list.component';
import { UserSearchComponent } from './layout/admin-layout/user-search/user-search.component';
import { EmployerJobListComponent } from './layout/employer-layout/employer-job-list/employer-job-list.component';
import { JobCreateComponent } from './layout/employer-layout/job-create/job-create.component';
import { EmployerApplicationsComponent } from './layout/employer-layout/employer-applications/employer-applications.component';
import { ProfileComponent } from './layout/jobseeker-layout/profile/profile.component';
import { SavedJobsComponent } from './layout/jobseeker-layout/saved-jobs/saved-jobs.component';
import { AppliedJobsComponent } from './layout/jobseeker-layout/applied-jobs/applied-jobs.component';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
    { path: '', redirectTo: 'companies', pathMatch: 'full' },
    { path: 'login', component: LoginComponent },
    { path: 'register', component: RegisterComponent },
    { path: 'companies', component: CompaniesComponent },
    { path: 'contact', component: ContactFormComponent },
    { path: 'jobs', component: JobsComponent },
    { path: 'jobs/:id', component: JobDetailComponent },
    {
        path: 'admin/companies',
        component: CompanyManagementComponent,
        canActivate: [authGuard],
        data: { roles: ['ROLE_ADMIN'] }
    },
    {
        path: 'admin/contacts',
        component: ContactListComponent,
        canActivate: [authGuard],
        data: { roles: ['ROLE_ADMIN'] }
    },
    {
        path: 'admin/users',
        component: UserSearchComponent,
        canActivate: [authGuard],
        data: { roles: ['ROLE_ADMIN'] }
    },
    {
        path: 'employer/jobs',
        component: EmployerJobListComponent,
        canActivate: [authGuard],
        data: { roles: ['ROLE_EMPLOYER'] }
    },
    {
        path: 'employer/jobs/new',
        component: JobCreateComponent,
        canActivate: [authGuard],
        data: { roles: ['ROLE_EMPLOYER'] }
    },
    {
        path: 'employer/jobs/:jobId/applications',
        component: EmployerApplicationsComponent,
        canActivate: [authGuard],
        data: { roles: ['ROLE_EMPLOYER'] }
    },
    {
        path: 'jobseeker/profile',
        component: ProfileComponent,
        canActivate: [authGuard],
        data: { roles: ['ROLE_JOB_SEEKER'] }
    },
    {
        path: 'jobseeker/saved-jobs',
        component: SavedJobsComponent,
        canActivate: [authGuard],
        data: { roles: ['ROLE_JOB_SEEKER'] }
    },
    {
        path: 'jobseeker/applications',
        component: AppliedJobsComponent,
        canActivate: [authGuard],
        data: { roles: ['ROLE_JOB_SEEKER'] }
    }
];

