# Angular Frontend Implementation Guidelines for Job Portal

This document is generated from the current Spring Boot backend codebase in this workspace. It is designed to be a complete, beginner-friendly guide for building an Angular UI that integrates with the backend without guesswork.

---

## Table of Contents
1. Project Overview
2. Backend Analysis Summary
3. Recommended Angular Architecture
4. Angular Project Setup
5. Backend API Analysis (All Endpoints)
6. Authentication and Authorization Flow
7. UI Pages Breakdown
8. Angular Service Layer Design
9. Form Handling Guidelines
10. Routing Strategy
11. State Management Recommendation
12. UI/UX Recommendations
13. Suggested Angular Components
14. Suggested Angular Interfaces/Models
15. API Integration Flow
16. Development Best Practices
17. Final Frontend Implementation Roadmap

---

# 1. Project Overview

## 1.1 What the backend application does
The backend is a Job Portal platform that supports:
- Company management (admin only)
- Job posting by employers
- Job applications by job seekers
- Profile management (including file uploads)
- Contact messages from visitors
- Role-based access control and JWT authentication

## 1.2 Major modules and features
- Auth: login and registration with JWT issuance
- Companies: list public companies with jobs; admin can create/update/delete
- Jobs: employers create jobs, update status, and manage applications
- Users: admin can promote to employer and assign companies; job seekers manage profile, saved jobs, and applications
- Contacts: public contact form; admin view, sort, paginate, and close messages
- CSRF: token endpoint for UI to send CSRF header

## 1.3 User roles and permissions
- Admin: manage companies, manage contacts, manage user roles and company assignment
- Employer: manage jobs and job applications for their company
- Job Seeker: manage profile, saved jobs, and job applications
- Public: register, login, view companies, send contact message, test logging, fetch CSRF token

## 1.4 Complete application flow (high level)
1. Public user registers or logs in.
2. After login, UI receives JWT token and stores it.
3. For any POST/PUT/PATCH/DELETE, UI also sends CSRF header from `/api/csrf-token/public`.
4. Admin can create companies and convert users to employers.
5. Employers create jobs; job seekers can save/apply.
6. Job seekers upload profile data, picture, and resume.

---

# 2. Backend Analysis Summary

## 2.1 Project structure (backend)
```
src/main/java/com/sanket/jobportal/
  auth/                 AuthController
  aspects/              AOP logging, validation, auditing
  audit/                AuditorAwareImpl (JPA auditing)
  cache/                Caffeine cache config
  company/              CompanyController + services
  config/web/           API versioning and /api prefix
  constants/            ApplicationConstants
  contact/              ContactController + services
  dto/                  Request/response DTOs
  entity/               JPA entities
  exception/            Global exception handling
  job/                  JobController + services
  otel/                 OpenTelemetry appender
  repository/           Spring Data JPA repositories
  security/             Security config, JWT filter, auth providers
  user/                 UserController + services
  util/                 ApplicationUtility mapping helpers
```

## 2.2 Controllers and endpoints
- `AuthController`: login, register
- `CompanyController`: public and admin company management
- `ContactController`: public contact form, admin contact operations
- `JobController`: employer job management and applications
- `UserController`: admin user management, job seeker profile/saved/jobs/applications
- `CsrfController`: CSRF token
- `LoggingController`: logging test endpoint

## 2.3 Services
- `ICompanyService` and `CompanyServiceImpl`
- `IContactService` and `ContactServiceImpl`
- `IJobService` and `JobServiceImpl`
- `IUserService` and `UserServiceImpl`

## 2.4 Repositories
- `CompanyRepository`, `ContactRepository`, `JobRepository`
- `JobApplicationRepository`, `JobPortalUserRepository`, `ProfileRepository`, `RoleRepository`

## 2.5 Entities and relationships
- `JobPortalUser` -> `Role` (many-to-one)
- `JobPortalUser` -> `Company` (many-to-one)
- `JobPortalUser` -> `Profile` (one-to-one)
- `JobPortalUser` -> `Job` (many-to-many saved jobs)
- `JobPortalUser` -> `JobApplication` (one-to-many)
- `Company` -> `Job` (one-to-many)
- `Job` -> `JobApplication` (one-to-many)

## 2.6 Security configuration and auth flow
- JWT authentication via `JwtTokenValidatorFilter`.
- JWT generated in `AuthController` using `JwtUtil`.
- CSRF enabled, token issued via `/api/csrf-token/public`.
- Role-based access control by path in `PathsConfig`.
- Non-prod auth provider does not validate password.

## 2.7 Exception handling
- `GlobalExceptionHandler` returns `ErrorResponseDto` for general errors.
- Validation errors return a `Map<String, String>` of field to message.

## 2.8 Validation rules
Defined in DTOs and enforced by Spring validation.

## 2.9 Pagination, sorting, filtering
Contacts: sort and pagination via query params.

## 2.10 File upload and download
- Profile creation uses multipart upload for JSON profile + optional picture + resume.
- Profile picture and resume download endpoints return bytes.

## 2.11 Configuration and environments
- `application.properties`, `application-qa.properties`, `application-prod.properties`
- CORS configured via `app.cors.*` properties.
- JWT settings in `jwt.properties`.

## 2.12 Third-party integrations
- MySQL
- Spring Security, Spring Data JPA
- JJWT
- Caffeine cache
- Micrometer tracing
- OpenTelemetry appender

## 2.13 API naming conventions
- All endpoints use `/api` prefix.
- Role based paths include `/admin`, `/employer`, `/jobseeker`, `/public`.

## 2.14 Response patterns
- Most endpoints return DTOs or plain strings.
- Login returns `LoginResponseDto`.
- Errors: `ErrorResponseDto` or validation map.

## 2.15 Filters and interceptors
- `JwtTokenValidatorFilter` validates JWT and sets authentication.

## 2.16 Swagger/OpenAPI
- Swagger paths are whitelisted in `PathsConfig`, but no Swagger config class found.

---

# 3. Recommended Angular Architecture

## 3.1 Folder structure
```
src/
  app/
    core/
      auth/
      guards/
      interceptors/
      services/
      models/
      config/
    shared/
      components/
      directives/
      pipes/
      validators/
    layout/
      admin-layout/
      employer-layout/
      jobseeker-layout/
      public-layout/
    features/
      auth/
      companies/
      jobs/
      applications/
      profiles/
      contacts/
      admin/
    app-routing.module.ts
    app.module.ts
  assets/
  environments/
```

## 3.2 Core module
Contains:
- `AuthService`, `TokenService`, `CsrfService`
- `ApiService` (base HTTP wrapper)
- Interceptors (JWT, CSRF, error handler)
- Guards (role based, auth)
- Configuration constants

## 3.3 Shared module
Contains:
- reusable UI components (table, modal, loader)
- shared validators (email, password, etc.)
- shared pipes (date formatting, status labels)

## 3.4 Feature modules
- AuthModule
- CompaniesModule
- JobsModule
- ApplicationsModule
- ProfilesModule
- ContactsModule
- AdminModule

## 3.5 Layout module
Separate layouts for Admin, Employer, Job Seeker, Public.

## 3.6 Routing
- Lazy load feature modules
- Use guards per role

## 3.7 State management recommendation
Use RxJS + services + `BehaviorSubject` for shared state. NgRx is optional unless the app grows significantly. Start simple.

## 3.8 Environment configuration
Use `environment.ts` and `environment.prod.ts` for:
- `apiBaseUrl`
- `mediaType`
- `appName`

## 3.9 API constants management
Create a file `core/config/api-endpoints.ts` that lists all API paths (see Section 5).

---

# 4. Angular Project Setup

## 4.1 Recommended versions
- Node.js: 18.x or 20.x
- Angular: latest stable (v17+ recommended)
- TypeScript: default bundled with Angular CLI

## 4.2 Setup steps
1. Install Node.js.
2. Install Angular CLI:
```bash
npm install -g @angular/cli
```
3. Create project:
```bash
ng new jobportal-ui --routing --style=scss
```
4. Add recommended libraries:
```bash
npm install @angular/material @angular/cdk @angular/animations
npm install jwt-decode
```

## 4.3 UI framework recommendation
Angular Material is a good fit for tables, forms, dialogs, and layout.

## 4.4 Environment setup example
```ts
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:8080/api',
  mediaType: 'application/vnd.sanket+json;v=1.0'
};
```

---

# 5. Backend API Analysis (All Endpoints)

## 5.1 Common headers
| Header | Required | Notes |
|---|---|---|
| Accept | Yes | `application/vnd.sanket+json;v=1.0` |
| Content-Type | For JSON | Same as Accept for JSON requests |
| Authorization | For secured | `Bearer <jwt>` |
| CSRF header | For state change | Use `/api/csrf-token/public` to fetch token and header name |

## 5.2 Endpoint summary table
| Module | Method | Path | Auth | Role |
|---|---|---|---|---|
| Security | GET | `/api/csrf-token/public` | No | Public |
| Auth | POST | `/api/auth/login/public` | No | Public |
| Auth | POST | `/api/auth/register/public` | No | Public |
| Auth | POST | `/api/auth/logout` | Yes | Any authenticated |
| Company | GET | `/api/companies/public` | No | Public |
| Company | POST | `/api/companies/admin` | Yes | Admin |
| Company | GET | `/api/companies/admin` | Yes | Admin |
| Company | PUT | `/api/companies/{id}/admin` | Yes | Admin |
| Company | DELETE | `/api/companies/{id}/admin` | Yes | Admin |
| Contact | POST | `/api/contacts/public` | No | Public |
| Contact | GET | `/api/contacts/admin` | Yes | Admin |
| Contact | GET | `/api/contacts/sort/admin` | Yes | Admin |
| Contact | GET | `/api/contacts/page/admin` | Yes | Admin |
| Contact | PATCH | `/api/contacts/{id}/status/admin` | Yes | Admin |
| Job | GET | `/api/jobs/employer` | Yes | Employer |
| Job | POST | `/api/jobs/employer` | Yes | Employer |
| Job | PATCH | `/api/jobs/{jobId}/status/employer` | Yes | Employer |
| Job | GET | `/api/jobs/applications/{jobId}/employer` | Yes | Employer |
| Job | PATCH | `/api/jobs/applications/employer` | Yes | Employer |
| User | GET | `/api/users/search/admin` | Yes | Admin |
| User | PATCH | `/api/users/{userId}/role/employer/admin` | Yes | Admin |
| User | PATCH | `/api/users/{userId}/company/{companyId}/admin` | Yes | Admin |
| User | PUT | `/api/users/profile/jobseeker` | Yes | Job Seeker |
| User | GET | `/api/users/profile/jobseeker` | Yes | Job Seeker |
| User | GET | `/api/users/profile/picture/jobseeker` | Yes | Job Seeker |
| User | GET | `/api/users/profile/resume/jobseeker` | Yes | Job Seeker |
| User | POST | `/api/users/saved-jobs/{jobId}/jobseeker` | Yes | Job Seeker |
| User | DELETE | `/api/users/saved-jobs/{jobId}/jobseeker` | Yes | Job Seeker |
| User | GET | `/api/users/saved-jobs/jobseeker` | Yes | Job Seeker |
| User | POST | `/api/users/job-applications/jobseeker` | Yes | Job Seeker |
| User | DELETE | `/api/users/job-applications/{jobId}/jobseeker` | Yes | Job Seeker |
| User | GET | `/api/users/job-applications/jobseeker` | Yes | Job Seeker |
| Logging | GET | `/api/logging/public` | No | Public |

---

## 5.3 Detailed endpoints

### 5.3.1 GET `/api/csrf-token/public`
**Endpoint Details**
- Module name: Security
- Endpoint purpose: Get CSRF token and header name
- HTTP method: GET
- URL path: `/api/csrf-token/public`
- Authentication required: No
- Required roles/permissions: None
- Headers required: Accept
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
{ "token": "...", "parameterName": "_csrf", "headerName": "X-CSRF-TOKEN" }
```
- Error response example:
```json
{ "apiPath": "uri=/api/csrf-token/public", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "...", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: Core
- Angular component: none (service only)
- Angular service: `CsrfService.getToken()`
- Suggested UI form structure: none
- Suggested validation rules: none
- Suggested loading/error handling: silent retry or toast
- Suggested Angular route/page: none
- Suggested table/form/card layout: none
- Suggested reusable components: none

### 5.3.2 POST `/api/auth/login/public`
**Endpoint Details**
- Module name: Auth
- Endpoint purpose: Authenticate and issue JWT
- HTTP method: POST
- URL path: `/api/auth/login/public`
- Authentication required: No
- Required roles/permissions: None
- Headers required: Accept, Content-Type
- Query params: None
- Path params: None
- Validation rules: none on DTO
- Request payload example:
```json
{ "username": "admin@gmail.com", "password": "EazyBytes@1803" }
```
- Response payload example:
```json
{ "message": "OK", "user": { "userId": 1, "name": "Admin", "email": "admin@gmail.com", "role": "ROLE_ADMIN" }, "jwtToken": "<token>" }
```
- Error response example:
```json
{ "message": "Invalid username or password", "user": null, "jwtToken": null }
```

**Angular Integration Guidance**
- Angular module: AuthModule
- Angular component: `LoginComponent`
- Angular service: `AuthService.login()`
- Suggested UI form structure: email + password
- Suggested validation rules: required, email format
- Suggested loading/error handling: disable submit, show error message
- Suggested Angular route/page: `/login`
- Suggested table/form/card layout: card form
- Suggested reusable components: `Loader`, `Toast`

### 5.3.3 POST `/api/auth/register/public`
**Endpoint Details**
- Module name: Auth
- Endpoint purpose: Register a job seeker
- HTTP method: POST
- URL path: `/api/auth/register/public`
- Authentication required: No
- Required roles/permissions: None
- Headers required: Accept, Content-Type
- Query params: None
- Path params: None
- Validation rules:
  - name: 5-30 characters
  - email: valid format
  - mobileNumber: 10 digits
  - password: 8-20 characters
- Request payload example:
```json
{ "name": "John Tester", "email": "john.tester@gmail.com", "mobileNumber": "9876543210", "password": "Test@1234" }
```
- Response payload example:
```json
"User registered successfully"
```
- Error response example:
```json
{ "email": "Email is already registered", "password": "Choose a strong password" }
```

**Angular Integration Guidance**
- Angular module: AuthModule
- Angular component: `RegisterComponent`
- Angular service: `AuthService.register()`
- Suggested UI form structure: name, email, mobileNumber, password
- Suggested validation rules: mirror DTO annotations
- Suggested loading/error handling: show field errors from response map
- Suggested Angular route/page: `/register`
- Suggested table/form/card layout: card form
- Suggested reusable components: `Toast`, `ErrorState`

### 5.3.4 POST `/api/auth/logout`
**Endpoint Details**
- Module name: Auth
- Endpoint purpose: Revoke current JWT token (logout)
- HTTP method: POST
- URL path: `/api/auth/logout`
- Authentication required: Yes
- Required roles/permissions: Any authenticated user
- Headers required: Accept, Authorization
- Query params: None
- Path params: None
- Validation rules: Authorization header must be `Bearer <jwt>`
- Request payload example: None
- Response payload example:
```json
"Logged out successfully"
```
- Error response example:
```json
"Missing or invalid Authorization header"
```

**Angular Integration Guidance**
- Angular module: Core or AuthModule
- Angular component: `NavbarComponent` or `AccountMenuComponent`
- Angular service: `AuthService.logout()`
- Suggested UI behavior: clear JWT and user state, redirect to `/login`
- Suggested loading/error handling: show toast on success/failure

### 5.3.5 GET `/api/companies/public`
**Endpoint Details**
- Module name: Company
- Endpoint purpose: Public list of companies with active jobs
- HTTP method: GET
- URL path: `/api/companies/public`
- Authentication required: No
- Required roles/permissions: None
- Headers required: Accept
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
[{ "id": 1, "name": "Acme", "jobs": [ { "id": 10, "title": "Java Dev" } ] }]
```
- Error response example: `ErrorResponseDto`

**Angular Integration Guidance**
- Angular module: CompaniesModule
- Angular component: `CompanyListComponent`
- Angular service: `CompanyService.getPublicCompanies()`
- Suggested UI form structure: none
- Suggested validation rules: none
- Suggested loading/error handling: skeleton cards, retry
- Suggested Angular route/page: `/companies`
- Suggested table/form/card layout: cards with nested job list
- Suggested reusable components: `SkeletonLoader`, `CompanyCard`

### 5.3.6 POST `/api/companies/admin`
**Endpoint Details**
- Module name: Company
- Endpoint purpose: Admin creates company
- HTTP method: POST
- URL path: `/api/companies/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Accept, Content-Type, Authorization, CSRF
- Query params: None
- Path params: None
- Validation rules: CompanyDto constraints
- Request payload example:
```json
{ "name": "Acme Corp", "logo": "https://logo.png", "industry": "Software", "size": "100-500", "rating": 4.5, "locations": "Pune", "founded": 2012, "description": "...", "employees": 350, "website": "https://acme.com" }
```
- Response payload example:
```json
"Request processed successfully"
```
- Error response example:
```json
{ "name": "Name can not be empty" }
```

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `CompanyCreateComponent`
- Angular service: `CompanyService.createCompany()`
- Suggested UI form structure: company fields with sections
- Suggested validation rules: mirror DTO annotations
- Suggested loading/error handling: disable submit, show validation map
- Suggested Angular route/page: `/admin/companies/new`
- Suggested table/form/card layout: multi-section form
- Suggested reusable components: `FormField`, `Toast`

### 5.3.7 GET `/api/companies/admin`
**Endpoint Details**
- Module name: Company
- Endpoint purpose: Admin list of companies
- HTTP method: GET
- URL path: `/api/companies/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Accept, Authorization
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
[ { "id": 1, "name": "Acme" } ]
```
- Error response example: `ErrorResponseDto`

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `CompanyListAdminComponent`
- Angular service: `CompanyService.getAllAdmin()`
- Suggested UI form structure: none
- Suggested validation rules: none
- Suggested loading/error handling: table skeleton
- Suggested Angular route/page: `/admin/companies`
- Suggested table/form/card layout: data table
- Suggested reusable components: `DataTable`, `ConfirmDialog`

### 5.3.8 PUT `/api/companies/{id}/admin`
**Endpoint Details**
- Module name: Company
- Endpoint purpose: Update company
- HTTP method: PUT
- URL path: `/api/companies/{id}/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Accept, Content-Type, Authorization, CSRF
- Query params: None
- Path params: id
- Validation rules: CompanyDto constraints
- Request payload example:
```json
{ "id": 1, "name": "Acme Updated", "logo": "https://logo.png", "industry": "Software", "size": "100-500", "rating": 4.7, "locations": "Pune", "founded": 2012, "description": "Updated", "employees": 360, "website": "https://acme.com" }
```
- Response payload example:
```json
"Company details updated successfully"
```
- Error response example:
```json
"Failed to update Company details"
```

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `CompanyEditComponent`
- Angular service: `CompanyService.updateCompany(id)`
- Suggested UI form structure: prefilled form
- Suggested validation rules: mirror DTO annotations
- Suggested loading/error handling: inline form errors
- Suggested Angular route/page: `/admin/companies/:id/edit`
- Suggested table/form/card layout: form
- Suggested reusable components: `FormField`, `Toast`

### 5.3.9 DELETE `/api/companies/{id}/admin`
**Endpoint Details**
- Module name: Company
- Endpoint purpose: Delete company
- HTTP method: DELETE
- URL path: `/api/companies/{id}/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Authorization, CSRF
- Query params: None
- Path params: id
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
"Company record deleted successfully."
```
- Error response example: `ErrorResponseDto`

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `CompanyListAdminComponent`
- Angular service: `CompanyService.deleteCompany(id)`
- Suggested UI form structure: confirmation dialog
- Suggested validation rules: none
- Suggested loading/error handling: show toast
- Suggested Angular route/page: `/admin/companies`
- Suggested table/form/card layout: data table
- Suggested reusable components: `ConfirmDialog`, `Toast`

### 5.3.10 POST `/api/contacts/public`
**Endpoint Details**
- Module name: Contact
- Endpoint purpose: Public contact message
- HTTP method: POST
- URL path: `/api/contacts/public`
- Authentication required: No
- Required roles/permissions: None
- Headers required: Accept, Content-Type
- Query params: None
- Path params: None
- Validation rules:
  - email: valid format
  - message: 5-500 characters
  - name: 5-30 characters
  - subject: 5-150 characters
  - userType: Job Seeker | Employer | Other
- Request payload example:
```json
{ "email": "visitor@gmail.com", "message": "I want to know more", "name": "Visitor", "subject": "Pricing", "userType": "Other" }
```
- Response payload example:
```json
"Request processed successfully"
```
- Error response example:
```json
{ "email": "Invalid email address" }
```

**Angular Integration Guidance**
- Angular module: ContactsModule
- Angular component: `ContactFormComponent`
- Angular service: `ContactService.sendMessage()`
- Suggested UI form structure: name, email, subject, message, userType
- Suggested validation rules: mirror DTO annotations
- Suggested loading/error handling: disable submit, show toast
- Suggested Angular route/page: `/contact`
- Suggested table/form/card layout: form card
- Suggested reusable components: `FormField`, `Toast`

### 5.3.11 GET `/api/contacts/admin`
**Endpoint Details**
- Module name: Contact
- Endpoint purpose: List NEW messages
- HTTP method: GET
- URL path: `/api/contacts/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Authorization
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
[ { "id": 1, "name": "Visitor", "status": "NEW" } ]
```
- Error response example: `ErrorResponseDto`

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `ContactListComponent`
- Angular service: `ContactService.getNewMessages()`
- Suggested UI form structure: none
- Suggested validation rules: none
- Suggested loading/error handling: table skeleton
- Suggested Angular route/page: `/admin/contacts`
- Suggested table/form/card layout: data table
- Suggested reusable components: `DataTable`, `Pagination`

### 5.3.12 GET `/api/contacts/sort/admin`
**Endpoint Details**
- Module name: Contact
- Endpoint purpose: List NEW messages sorted
- HTTP method: GET
- URL path: `/api/contacts/sort/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Authorization
- Query params: sortBy, sortDir
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
[ { "id": 1, "name": "Visitor", "createdAt": "..." } ]
```
- Error response example: `ErrorResponseDto`

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `ContactListComponent`
- Angular service: `ContactService.getSorted(sortBy, sortDir)`
- Suggested UI form structure: sorting dropdowns
- Suggested validation rules: none
- Suggested loading/error handling: show loading overlay
- Suggested Angular route/page: `/admin/contacts`
- Suggested table/form/card layout: data table
- Suggested reusable components: `SortHeader`

### 5.3.13 GET `/api/contacts/page/admin`
**Endpoint Details**
- Module name: Contact
- Endpoint purpose: Paginated NEW messages
- HTTP method: GET
- URL path: `/api/contacts/page/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Authorization
- Query params: pageNumber, pageSize, sortBy, sortDir
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
{ "content": [ { "id": 1, "name": "Visitor" } ], "totalElements": 10, "totalPages": 2, "number": 0, "size": 5 }
```
- Error response example: `ErrorResponseDto`

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `ContactListComponent`
- Angular service: `ContactService.getPaged(...)`
- Suggested UI form structure: pagination controls
- Suggested validation rules: none
- Suggested loading/error handling: show skeleton rows
- Suggested Angular route/page: `/admin/contacts`
- Suggested table/form/card layout: data table with pagination
- Suggested reusable components: `Pagination`

### 5.3.14 PATCH `/api/contacts/{id}/status/admin`
**Endpoint Details**
- Module name: Contact
- Endpoint purpose: Close a message
- HTTP method: PATCH
- URL path: `/api/contacts/{id}/status/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Authorization, CSRF
- Query params: None
- Path params: id
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
"Contact message updated successfully."
```
- Error response example:
```json
"Failed to update contact message."
```

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `ContactListComponent`
- Angular service: `ContactService.closeMessage(id)`
- Suggested UI form structure: action button
- Suggested validation rules: none
- Suggested loading/error handling: toast on success
- Suggested Angular route/page: `/admin/contacts`
- Suggested table/form/card layout: data table
- Suggested reusable components: `ConfirmDialog`, `Toast`

### 5.3.15 GET `/api/jobs/employer`
**Endpoint Details**
- Module name: Job
- Endpoint purpose: List jobs for employer company
- HTTP method: GET
- URL path: `/api/jobs/employer`
- Authentication required: Yes
- Required roles/permissions: ROLE_EMPLOYER
- Headers required: Authorization
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
[ { "id": 10, "title": "Java Dev", "status": "DRAFT" } ]
```
- Error response example: `ErrorResponseDto`

**Angular Integration Guidance**
- Angular module: JobsModule
- Angular component: `EmployerJobListComponent`
- Angular service: `JobService.getEmployerJobs()`
- Suggested UI form structure: none
- Suggested validation rules: none
- Suggested loading/error handling: skeleton table
- Suggested Angular route/page: `/employer/jobs`
- Suggested table/form/card layout: data table
- Suggested reusable components: `StatusBadge`, `Pagination`

### 5.3.16 POST `/api/jobs/employer`
**Endpoint Details**
- Module name: Job
- Endpoint purpose: Create job
- HTTP method: POST
- URL path: `/api/jobs/employer`
- Authentication required: Yes
- Required roles/permissions: ROLE_EMPLOYER
- Headers required: Authorization, CSRF, Content-Type
- Query params: None
- Path params: None
- Validation rules: JobDto constraints
- Request payload example:
```json
{ "title": "Java Backend Engineer", "companyId": 1, "location": "Pune", "workType": "Onsite", "jobType": "Full-time", "category": "Engineering", "experienceLevel": "Mid", "salaryMin": 600000, "salaryMax": 900000, "salaryCurrency": "INR", "salaryPeriod": "YEAR", "description": "Build REST APIs", "requirements": "3+ years", "benefits": "Insurance", "featured": true, "urgent": false, "remote": false }
```
- Response payload example:
```json
{ "id": 10, "title": "Java Backend Engineer", "status": "DRAFT" }
```
- Error response example:
```json
{ "title": "Job title is required" }
```

**Angular Integration Guidance**
- Angular module: JobsModule
- Angular component: `JobCreateComponent`
- Angular service: `JobService.createJob()`
- Suggested UI form structure: multi-step or sectioned form
- Suggested validation rules: mirror DTO annotations
- Suggested loading/error handling: disable submit, show field errors
- Suggested Angular route/page: `/employer/jobs/new`
- Suggested table/form/card layout: form
- Suggested reusable components: `FormField`, `Toast`

### 5.3.17 PATCH `/api/jobs/{jobId}/status/employer`
**Endpoint Details**
- Module name: Job
- Endpoint purpose: Change job status
- HTTP method: PATCH
- URL path: `/api/jobs/{jobId}/status/employer`
- Authentication required: Yes
- Required roles/permissions: ROLE_EMPLOYER
- Headers required: Authorization, CSRF
- Query params: None
- Path params: jobId
- Validation rules: status must be ACTIVE, CLOSED, or DRAFT
- Request payload example:
```json
{ "status": "ACTIVE" }
```
- Response payload example:
```json
{ "id": 10, "status": "ACTIVE" }
```
- Error response example:
```json
{ "message": "Status is required" }
```

**Angular Integration Guidance**
- Angular module: JobsModule
- Angular component: `EmployerJobListComponent`
- Angular service: `JobService.updateStatus(jobId, status)`
- Suggested UI form structure: status dropdown
- Suggested validation rules: restrict to ACTIVE, CLOSED, DRAFT
- Suggested loading/error handling: inline row loader
- Suggested Angular route/page: `/employer/jobs`
- Suggested table/form/card layout: data table
- Suggested reusable components: `StatusSelect`

### 5.3.18 GET `/api/jobs/applications/{jobId}/employer`
**Endpoint Details**
- Module name: Job
- Endpoint purpose: Get applications for a job
- HTTP method: GET
- URL path: `/api/jobs/applications/{jobId}/employer`
- Authentication required: Yes
- Required roles/permissions: ROLE_EMPLOYER
- Headers required: Authorization
- Query params: None
- Path params: jobId
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
[ { "id": 1, "userName": "John", "status": "PENDING" } ]
```
- Error response example: `ErrorResponseDto`

**Angular Integration Guidance**
- Angular module: ApplicationsModule
- Angular component: `EmployerApplicationsComponent`
- Angular service: `JobService.getApplications(jobId)`
- Suggested UI form structure: none
- Suggested validation rules: none
- Suggested loading/error handling: skeleton rows
- Suggested Angular route/page: `/employer/jobs/:jobId/applications`
- Suggested table/form/card layout: data table
- Suggested reusable components: `ProfilePreview`, `StatusBadge`

### 5.3.19 PATCH `/api/jobs/applications/employer`
**Endpoint Details**
- Module name: Job
- Endpoint purpose: Update application status/notes
- HTTP method: PATCH
- URL path: `/api/jobs/applications/employer`
- Authentication required: Yes
- Required roles/permissions: ROLE_EMPLOYER
- Headers required: Authorization, CSRF
- Query params: None
- Path params: None
- Validation rules: applicationId required, status required
- Request payload example:
```json
{ "applicationId": 1, "status": "IN_REVIEW", "notes": "Good profile" }
```
- Response payload example:
```json
"Application updated successfully"
```
- Error response example:
```json
"Failed to update application"
```

**Angular Integration Guidance**
- Angular module: ApplicationsModule
- Angular component: `EmployerApplicationsComponent`
- Angular service: `JobService.updateApplication()`
- Suggested UI form structure: modal or inline editor
- Suggested validation rules: status must be one of enum values
- Suggested loading/error handling: disable save, show toast
- Suggested Angular route/page: `/employer/jobs/:jobId/applications`
- Suggested table/form/card layout: data table
- Suggested reusable components: `Modal`, `Toast`

### 5.3.20 GET `/api/users/search/admin`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Search user
- HTTP method: GET
- URL path: `/api/users/search/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Authorization
- Query params: email
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
{ "userId": 5, "name": "John", "email": "john@example.com", "role": "ROLE_JOB_SEEKER" }
```
- Error response example:
```json
{ "message": "User not found with email: ..." }
```

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `UserSearchComponent`
- Angular service: `UserService.searchByEmail()`
- Suggested UI form structure: search input + button
- Suggested validation rules: email format
- Suggested loading/error handling: show inline error
- Suggested Angular route/page: `/admin/users`
- Suggested table/form/card layout: search card + results table
- Suggested reusable components: `SearchBar`

### 5.3.21 PATCH `/api/users/{userId}/role/employer/admin`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Change role to employer
- HTTP method: PATCH
- URL path: `/api/users/{userId}/role/employer/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Authorization, CSRF
- Query params: None
- Path params: userId
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
{ "userId": 5, "role": "ROLE_EMPLOYER" }
```
- Error response example: `ErrorResponseDto`

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `UserRoleComponent`
- Angular service: `UserService.elevateToEmployer(userId)`
- Suggested UI form structure: action button
- Suggested validation rules: none
- Suggested loading/error handling: confirmation + toast
- Suggested Angular route/page: `/admin/users`
- Suggested table/form/card layout: results table
- Suggested reusable components: `ConfirmDialog`, `Toast`

### 5.3.22 PATCH `/api/users/{userId}/company/{companyId}/admin`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Assign employer to company
- HTTP method: PATCH
- URL path: `/api/users/{userId}/company/{companyId}/admin`
- Authentication required: Yes
- Required roles/permissions: ROLE_ADMIN
- Headers required: Authorization, CSRF
- Query params: None
- Path params: userId, companyId
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
{ "userId": 5, "companyId": 1, "companyName": "Acme" }
```
- Error response example: `ErrorResponseDto`

**Angular Integration Guidance**
- Angular module: AdminModule
- Angular component: `UserCompanyAssignComponent`
- Angular service: `UserService.assignCompany(userId, companyId)`
- Suggested UI form structure: company select dropdown
- Suggested validation rules: company selection required
- Suggested loading/error handling: disable submit, show toast
- Suggested Angular route/page: `/admin/users`
- Suggested table/form/card layout: form or modal
- Suggested reusable components: `Select`, `Modal`

### 5.3.23 PUT `/api/users/profile/jobseeker`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Create or update profile with files
- HTTP method: PUT
- URL path: `/api/users/profile/jobseeker`
- Authentication required: Yes
- Required roles/permissions: ROLE_JOB_SEEKER
- Headers required: Authorization, CSRF, multipart/form-data
- Query params: None
- Path params: None
- Request parts:
  - `profile` (JSON string)
  - `profilePicture` (optional file)
  - `resume` (optional file)
- Validation rules:
  - jobTitle, location, experienceLevel, professionalBio required
- Request payload example (profile part):
```json
{ "jobTitle": "Backend Engineer", "location": "Pune", "experienceLevel": "Mid", "professionalBio": "Java dev", "portfolioWebsite": "https://me.com" }
```
- Response payload example:
```json
{ "id": 1, "userId": 5, "jobTitle": "Backend Engineer", "profilePictureName": "pic.png", "resumeName": "cv.pdf" }
```
- Error response example:
```json
{ "jobTitle": "Job title is required" }
```

**Angular Integration Guidance**
- Angular module: ProfilesModule
- Angular component: `ProfileEditComponent`
- Angular service: `UserService.saveProfile()`
- Suggested UI form structure: profile form + file upload fields
- Suggested validation rules: mirror DTO annotations
- Suggested loading/error handling: upload progress + toast
- Suggested Angular route/page: `/jobseeker/profile`
- Suggested table/form/card layout: form with upload section
- Suggested reusable components: `FileUploader`, `FormField`

### 5.3.24 GET `/api/users/profile/jobseeker`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Fetch profile data
- HTTP method: GET
- URL path: `/api/users/profile/jobseeker`
- Authentication required: Yes
- Required roles/permissions: ROLE_JOB_SEEKER
- Headers required: Authorization
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
{ "jobTitle": "Backend Engineer", "location": "Pune", "experienceLevel": "Mid" }
```
- Error response example:
```json
{ "apiPath": "uri=/api/users/profile/jobseeker", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "User not found with email", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: ProfilesModule
- Angular component: `ProfileViewComponent`
- Angular service: `UserService.getProfile()`
- Suggested UI form structure: read-only view
- Suggested validation rules: none
- Suggested loading/error handling: skeleton card
- Suggested Angular route/page: `/jobseeker/profile`
- Suggested table/form/card layout: card
- Suggested reusable components: `ProfileCard`

### 5.3.25 GET `/api/users/profile/picture/jobseeker`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Fetch profile picture bytes
- HTTP method: GET
- URL path: `/api/users/profile/picture/jobseeker`
- Authentication required: Yes
- Required roles/permissions: ROLE_JOB_SEEKER
- Headers required: Authorization
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example: binary blob with content-type
- Error response example:
```json
{ "apiPath": "uri=/api/users/profile/picture/jobseeker", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "User not found with email", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: ProfilesModule
- Angular component: `ProfileViewComponent`
- Angular service: `UserService.getProfilePicture()`
- Suggested UI: display image from blob
- Suggested loading/error handling: fallback avatar
- Suggested Angular route/page: `/jobseeker/profile`
- Suggested reusable components: `Avatar`

### 5.3.26 GET `/api/users/profile/resume/jobseeker`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Fetch resume bytes
- HTTP method: GET
- URL path: `/api/users/profile/resume/jobseeker`
- Authentication required: Yes
- Required roles/permissions: ROLE_JOB_SEEKER
- Headers required: Authorization
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example: binary blob with `Content-Disposition`
- Error response example:
```json
{ "apiPath": "uri=/api/users/profile/resume/jobseeker", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "User not found with email", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: ProfilesModule
- Angular component: `ProfileViewComponent`
- Angular service: `UserService.getResume()`
- Suggested UI: download button
- Suggested loading/error handling: show download error toast
- Suggested Angular route/page: `/jobseeker/profile`
- Suggested reusable components: `DownloadButton`

### 5.3.27 POST `/api/users/saved-jobs/{jobId}/jobseeker`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Save job
- HTTP method: POST
- URL path: `/api/users/saved-jobs/{jobId}/jobseeker`
- Authentication required: Yes
- Required roles/permissions: ROLE_JOB_SEEKER
- Headers required: Authorization, CSRF
- Query params: None
- Path params: jobId
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
{ "id": 10, "title": "Java Dev" }
```
- Error response example:
```json
{ "apiPath": "uri=/api/users/saved-jobs/10/jobseeker", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "Job not found with ID: 10", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: JobsModule
- Angular component: `JobDetailComponent`
- Angular service: `UserService.saveJob(jobId)`
- Suggested UI: save toggle button
- Suggested loading/error handling: optimistic UI + toast
- Suggested Angular route/page: `/jobs/:id`
- Suggested reusable components: `SaveToggle`

### 5.3.28 DELETE `/api/users/saved-jobs/{jobId}/jobseeker`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Unsave job
- HTTP method: DELETE
- URL path: `/api/users/saved-jobs/{jobId}/jobseeker`
- Authentication required: Yes
- Required roles/permissions: ROLE_JOB_SEEKER
- Headers required: Authorization, CSRF
- Query params: None
- Path params: jobId
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
"Job unsaved successfully"
```
- Error response example:
```json
{ "apiPath": "uri=/api/users/saved-jobs/10/jobseeker", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "Job not found with ID: 10", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: JobsModule
- Angular component: `JobDetailComponent` or `SavedJobsComponent`
- Angular service: `UserService.unsaveJob(jobId)`
- Suggested UI: save toggle button
- Suggested loading/error handling: optimistic UI + toast
- Suggested Angular route/page: `/jobs/:id` or `/jobseeker/saved-jobs`
- Suggested reusable components: `SaveToggle`

### 5.3.29 GET `/api/users/saved-jobs/jobseeker`
**Endpoint Details**
- Module name: User
- Endpoint purpose: List saved jobs
- HTTP method: GET
- URL path: `/api/users/saved-jobs/jobseeker`
- Authentication required: Yes
- Required roles/permissions: ROLE_JOB_SEEKER
- Headers required: Authorization
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
[ { "id": 10, "title": "Java Dev" } ]
```
- Error response example:
```json
{ "apiPath": "uri=/api/users/saved-jobs/jobseeker", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "User not found with email", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: JobsModule
- Angular component: `SavedJobsComponent`
- Angular service: `UserService.getSavedJobs()`
- Suggested UI: job cards list
- Suggested loading/error handling: skeleton cards
- Suggested Angular route/page: `/jobseeker/saved-jobs`
- Suggested reusable components: `JobCard`

### 5.3.30 POST `/api/users/job-applications/jobseeker`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Apply for job
- HTTP method: POST
- URL path: `/api/users/job-applications/jobseeker`
- Authentication required: Yes
- Required roles/permissions: ROLE_JOB_SEEKER
- Headers required: Authorization, CSRF
- Query params: None
- Path params: None
- Validation rules: jobId required
- Request payload example:
```json
{ "jobId": 10, "coverLetter": "I am interested" }
```
- Response payload example:
```json
{ "id": 1, "status": "PENDING", "job": { "id": 10, "title": "Java Dev" } }
```
- Error response example:
```json
{ "apiPath": "uri=/api/users/job-applications/jobseeker", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "You have already applied for this job", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: ApplicationsModule
- Angular component: `JobApplyComponent`
- Angular service: `UserService.applyForJob()`
- Suggested UI: modal or form section
- Suggested validation rules: cover letter optional
- Suggested loading/error handling: disable submit, show toast
- Suggested Angular route/page: `/jobs/:id/apply`
- Suggested reusable components: `Modal`, `Toast`

### 5.3.31 DELETE `/api/users/job-applications/{jobId}/jobseeker`
**Endpoint Details**
- Module name: User
- Endpoint purpose: Withdraw job application
- HTTP method: DELETE
- URL path: `/api/users/job-applications/{jobId}/jobseeker`
- Authentication required: Yes
- Required roles/permissions: ROLE_JOB_SEEKER
- Headers required: Authorization, CSRF
- Query params: None
- Path params: jobId
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
"Application withdrawn successfully"
```
- Error response example:
```json
{ "apiPath": "uri=/api/users/job-applications/10/jobseeker", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "You have not applied for this job", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: ApplicationsModule
- Angular component: `JobSeekerApplicationsComponent`
- Angular service: `UserService.withdrawApplication(jobId)`
- Suggested UI: withdraw button
- Suggested loading/error handling: confirmation + toast
- Suggested Angular route/page: `/jobseeker/applications`
- Suggested reusable components: `ConfirmDialog`, `Toast`

### 5.3.32 GET `/api/users/job-applications/jobseeker`
**Endpoint Details**
- Module name: User
- Endpoint purpose: List job seeker applications
- HTTP method: GET
- URL path: `/api/users/job-applications/jobseeker`
- Authentication required: Yes
- Required roles/permissions: ROLE_JOB_SEEKER
- Headers required: Authorization
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
[ { "id": 1, "status": "PENDING", "job": { "id": 10, "title": "Java Dev" } } ]
```
- Error response example:
```json
{ "apiPath": "uri=/api/users/job-applications/jobseeker", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "User not found with email", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: ApplicationsModule
- Angular component: `JobSeekerApplicationsComponent`
- Angular service: `UserService.getJobSeekerApplications()`
- Suggested UI: list/table with status
- Suggested loading/error handling: skeleton rows
- Suggested Angular route/page: `/jobseeker/applications`
- Suggested reusable components: `StatusBadge`

### 5.3.33 GET `/api/logging/public`
**Endpoint Details**
- Module name: Logging
- Endpoint purpose: Test logging
- HTTP method: GET
- URL path: `/api/logging/public`
- Authentication required: No
- Required roles/permissions: None
- Headers required: Accept
- Query params: None
- Path params: None
- Validation rules: None
- Request payload example: None
- Response payload example:
```json
"Logging tested successfully"
```
- Error response example:
```json
{ "apiPath": "uri=/api/logging/public", "errorCode": "INTERNAL_SERVER_ERROR", "errorMessage": "...", "errorTime": "...", "traceId": "..." }
```

**Angular Integration Guidance**
- Angular module: Core
- Angular component: none
- Angular service: optional `SystemService.testLogging()`
- Suggested UI: none

---

# 6. Authentication and Authorization Flow
- Login returns JWT and user details.
- Token is required for any secured endpoint.
- CSRF token required for state changing requests.
- No refresh token flow exists in backend. When token expires, force login again.
- Use guards for role based route protection.

---

# 7. UI Pages Breakdown

## 7.1 Public pages
**Login**
- Purpose: authenticate user
- Components: login form, error banner
- APIs: POST `/api/auth/login/public`
- Forms: username/password
- Validation: required, email format
- UI behavior: disable submit while loading
- State: store JWT and user

**Register**
- Purpose: create job seeker
- Components: registration form
- APIs: POST `/api/auth/register/public`
- Validation: name length, email, mobile digits, password length

**Public Companies**
- Purpose: browse companies and jobs
- Components: company list, job cards
- APIs: GET `/api/companies/public`
- UI behavior: card list with job count

**Contact**
- Purpose: send message
- Components: contact form
- APIs: POST `/api/contacts/public`
- Validation: match DTO rules

## 7.2 Admin pages
**Company Management**
- Purpose: CRUD companies
- Components: list, create/edit form
- APIs: companies admin endpoints
- UI behavior: data table with actions

**Contact Management**
- Purpose: review and close messages
- Components: table, pagination, close button
- APIs: contacts admin endpoints

**User Role Management**
- Purpose: promote users, assign company
- Components: search, role assign, company select
- APIs: user admin endpoints

## 7.3 Employer pages
**Jobs**
- Purpose: list and manage jobs
- Components: job list, status dropdown
- APIs: jobs employer endpoints

**Applications**
- Purpose: view applicants, update status
- Components: application list, profile preview
- APIs: job applications endpoints

## 7.4 Job seeker pages
**Profile**
- Purpose: update profile with files
- Components: form, file upload
- APIs: profile endpoints

**Saved Jobs**
- Purpose: manage saved jobs
- Components: job cards with remove
- APIs: saved-jobs endpoints

**Applications**
- Purpose: list and withdraw
- Components: list/table
- APIs: job-applications endpoints

---

# 8. Angular Service Layer Design
- `ApiService`: base wrapper with base URL and headers
- `AuthService`: login, register, logout, token decode
- `CompanyService`: public and admin endpoints
- `ContactService`: public and admin endpoints
- `JobService`: employer job endpoints
- `UserService`: admin + job seeker endpoints

**Error handling strategy**
- Normalize errors to a common shape in `ErrorInterceptor`.
- Handle validation maps separately and display field errors.

**RxJS usage**
- Use `map`, `catchError`, `finalize` for loading states.

**Retry handling**
- Use `retry(1)` for transient GET calls (optional).

**Global toast/snackbar**
- Use a `NotificationService` and wrap in an Angular Material snack bar.

---

# 9. Form Handling Guidelines
- Use reactive forms.
- Implement validators matching backend rules.
- Show errors from backend validation map.
- For profile upload, use `FormData` with JSON string for profile.
- For file upload, show file size and type checks on client.

---

# 10. Routing Strategy
- Lazy load feature modules.
- Guards for admin, employer, job seeker.
- Public routes: login, register, companies, contact.

Example routes:
- `/login`, `/register`
- `/companies`, `/contact`
- `/admin/companies`, `/admin/contacts`, `/admin/users`
- `/employer/jobs`, `/employer/jobs/:id/applications`
- `/jobseeker/profile`, `/jobseeker/saved-jobs`, `/jobseeker/applications`

---

# 11. State Management Recommendation
- Use simple services with `BehaviorSubject` for user session and profile.
- Cache public companies in memory with refresh button.
- Introduce NgRx only if the UI becomes complex.

---

# 12. UI/UX Recommendations
- Responsive layout with mobile-first styles
- Skeleton loaders for lists
- Empty states with call-to-action
- Consistent status badges
- Pagination UI for contact management
- Search and filter UI for admin lists

---

# 13. Suggested Angular Components
- Navbar
- Sidebar
- Footer
- Data table
- Modal
- Confirmation dialog
- Loader
- Toast
- Search bar
- Pagination
- File uploader
- Role guard wrapper
- Empty state component
- Error state component

---

# 14. Suggested Angular Interfaces/Models
Use TypeScript interfaces based on backend DTOs, for example:
```ts
export interface LoginRequestDto { username: string; password: string; }
export interface LoginResponseDto { message: string; user: UserDto | null; jwtToken: string | null; }
export interface UserDto { userId: number; name: string; email: string; mobileNumber: string; role: string; companyId?: number; companyName?: string; createdAt?: string; }
export interface CompanyDto { id?: number; name: string; logo: string; industry: string; size: string; rating: number; locations: string; founded: number; description: string; employees: number; website: string; createdAt?: string; jobs?: JobDto[]; }
export interface JobDto { id?: number; title: string; companyId?: number; companyName?: string; companyLogo?: string; location: string; workType: string; jobType: string; category: string; experienceLevel: string; salaryMin: number; salaryMax: number; salaryCurrency: string; salaryPeriod: string; description: string; requirements?: string; benefits?: string; postedDate?: string; applicationDeadline?: string; applicationsCount?: number; featured?: boolean; urgent?: boolean; remote?: boolean; status?: string; }
export interface ContactRequestDto { email: string; message: string; name: string; subject: string; userType: 'Job Seeker' | 'Employer' | 'Other'; }
export interface ContactResponseDto { id: number; name: string; email: string; userType: string; subject: string; message: string; status: string; createdAt: string; }
export interface ProfileDto { id?: number; userId?: number; jobTitle: string; location: string; experienceLevel: string; professionalBio: string; portfolioWebsite?: string; profilePictureName?: string; profilePictureType?: string; resumeName?: string; resumeType?: string; createdAt?: string; updatedAt?: string; }
export interface ApplyJobRequestDto { jobId: number; coverLetter?: string; }
export type JobApplicationStatus = 'PENDING' | 'IN_REVIEW' | 'INTERVIEW' | 'HIRED' | 'REJECTED';
export interface UpdateJobApplicationDto { applicationId: number; status: JobApplicationStatus; notes?: string; }
export interface JobApplicationDto { id: number; userId: number; userName: string; userEmail: string; userMobileNumber: string; userProfile?: ProfileDto; job: JobDto; appliedAt: string; status: string; coverLetter?: string; notes?: string; }
```

---

# 15. API Integration Flow
1. UI sends login.
2. Receives JWT.
3. Stores JWT.
4. Adds JWT in all secured requests.
5. Uses CSRF token for state changes.

---

# 16. Development Best Practices
- Keep components small.
- Prefer shared components for reuse.
- Clean up subscriptions in `ngOnDestroy`.
- Do not store JWT in cookies.
- Use typed interfaces for all API responses.

---

# 17. Final Frontend Implementation Roadmap
1. Setup Angular project.
2. Build core services and interceptors.
3. Build auth module.
4. Build public pages.
5. Build admin pages.
6. Build employer pages.
7. Build job seeker pages.
8. Add polish and testing.
