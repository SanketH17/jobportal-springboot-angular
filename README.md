# JobPortal — Full-Stack Job Board Platform

<div align="center">

[![Java](https://img.shields.io/badge/Java-21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://openjdk.org/projects/jdk/21/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.0.5-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Angular](https://img.shields.io/badge/Angular-18-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docs.docker.com/compose/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

*A production-grade, multi-tenant job portal connecting job seekers with employers — built with modern Java, Angular, and containerised for zero-friction deployment.*

</div>

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Architecture & Design](#architecture--design)
4. [Technology Stack](#technology-stack)
5. [Project Structure](#project-structure)
6. [Setup & Installation](#setup--installation)
7. [Usage Guide](#usage-guide)
8. [API Documentation](#api-documentation)
9. [Key Technical Highlights](#key-technical-highlights)
10. [Development Workflow](#development-workflow)
11. [Testing](#testing)
12. [Deployment](#deployment)
13. [Screenshots / Demo](#screenshots--demo)
14. [Future Enhancements](#future-enhancements)
15. [Contribution Guidelines](#contribution-guidelines)
16. [Author](#author)
17. [License](#license)

---

## Project Overview

**JobPortal** is a full-stack, production-ready job board platform that bridges the gap between job seekers and employers. Built as a showcase of enterprise-grade engineering practices, it implements role-based access control, JWT-based stateless authentication, in-memory caching, AOP-driven cross-cutting concerns, and OpenTelemetry observability — all packaged as a containerised, single-command deployable system.

### Problem Statement

Traditional job portals are monolithic, hard to customise, and expose poor API design. This project was built to demonstrate how a real-world job portal can be architected from scratch using modern Spring Boot 4, Angular 18, and Docker Compose — with security, observability, and maintainability as first-class citizens.

### Business Value

| Stakeholder | Value Delivered |
|---|---|
| **Job Seekers** | Browse companies and jobs, apply with a cover letter, manage a rich profile with resume/photo upload, save favourite jobs |
| **Employers** | Post and manage job listings, review applicant profiles, track application status per-job |
| **Admins** | Manage companies and user roles, handle contact enquiries, search users across the platform |

### Key Highlights

- **Stateless JWT security** with token revocation via an in-memory Caffeine cache — no session state on the server.
- **Content-type-based API versioning** (`application/vnd.sanket+json;v=1.0`) via Spring MVC's `ApiVersionConfigurer`.
- **AOP-driven observability** — method execution time, exception auditing, and login success events are all captured transparently without polluting business logic.
- **HaveIBeenPwned integration** — new user passwords are checked against a real-world breached-password database at registration time.
- **Multi-stage Docker builds** for both the backend and frontend result in minimal, secure production images.
- **Production-hardened Nginx** configuration with security headers, gzip compression, long-lived asset caching, and a reverse proxy to the backend.

---

## Features

### Public (Unauthenticated)

- Browse all registered companies with details (industry, size, rating, employee count, founded year)
- Search and filter active job listings (work type, job type, experience level, salary range, category)
- View full job details including description, requirements, and benefits
- User registration with compromised-password detection
- Login with JWT token issuance (24 h dev / 1 h prod TTL)
- Contact form submission to reach the platform team

### Job Seeker (`ROLE_JOB_SEEKER`)

- Create and update a rich profile: job title, location, experience level, professional bio, portfolio URL
- Upload a profile picture and resume (stored as binary blobs, served with correct MIME types)
- Apply for jobs with an optional cover letter
- Withdraw an application
- Save and unsave job listings for later reference
- View all submitted applications with current status

### Employer (`ROLE_EMPLOYER`)

- Create new job listings with full metadata (salary range, work type, job type, category, deadline)
- View all jobs posted by their company
- Toggle job status: `ACTIVE`, `DRAFT`, or `CLOSED`
- View all applications submitted for a given job listing
- Update application status and add recruiter notes per applicant

### Admin (`ROLE_ADMIN`)

- Full CRUD on company records (create, read, update, delete)
- Search users by email address
- Elevate a user's role to `ROLE_EMPLOYER`
- Assign an employer user to a specific company
- Manage contact enquiries: view all, sort, paginate, and close resolved tickets

### Technical / Cross-cutting

- Custom media-type API versioning
- Structured JSON error responses with trace IDs (Micrometer Tracing integration)
- Spring JPA Auditing — every record tracks `createdAt`, `createdBy`, `updatedAt`, `updatedBy` automatically
- Dark / Light theme toggle in the UI with `localStorage` persistence and `prefers-color-scheme` detection
- CSRF interceptor on all unsafe HTTP methods in the Angular frontend

---

## Architecture & Design

### High-Level Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                       Docker Network                          │
│                                                               │
│  ┌─────────────────┐          ┌──────────────────────────┐   │
│  │   Angular 18    │  HTTP/   │    Spring Boot 4 API     │   │
│  │  (Nginx:80)     │──proxy──▶│    (Java 21 : 8080)      │   │
│  │                 │          │                          │   │
│  │  /api/* ──────────────────▶│  /api/**  (versioned)    │   │
│  │  /actuator/* ─────────────▶│  /jobportal/actuator/**  │   │
│  └─────────────────┘          └──────────┬───────────────┘   │
│                                          │ JPA / JDBC         │
│                                ┌─────────▼───────────────┐   │
│                                │       MySQL 8.4          │   │
│                                │   (container: db:3306)   │   │
│                                └─────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```

### Backend Layer Architecture

```
HTTP Request
    │
    ▼
[Nginx Reverse Proxy]          (Angular / External Client)
    │
    ▼
[JwtTokenValidatorFilter]      Validates Bearer token, populates SecurityContext
    │
    ▼
[Spring Security Filter Chain] Role-based access (PUBLIC / JOBSEEKER / EMPLOYER / ADMIN)
    │
    ▼
[Controller (@RestController)] Request mapping, input validation (@Valid)
    │
    ▼
[AOP Aspects]                  LoggingAndPerformanceAspect, ExceptionAuditAspect (transparent)
    │
    ▼
[Service Layer (Interface)]    Business logic, @Cacheable / @CacheEvict
    │
    ▼
[Repository (Spring Data JPA)] Database access, Named Queries, Batch fetch
    │
    ▼
[MySQL 8.4]
```

### Design Patterns Used

| Pattern | Where Applied |
|---|---|
| **Strategy** | `AuthenticationProvider` — separate implementations for prod and non-prod profiles |
| **AOP (Cross-cutting)** | Logging, performance monitoring, exception auditing, login auditing, registration validation |
| **Repository** | Spring Data JPA repositories per aggregate |
| **DTO / Record** | Java `record` types used as immutable DTOs throughout the API layer |
| **Factory / Builder** | Caffeine `CacheManager` bean assembly, JWT builder chain |
| **Guard / Filter** | Angular `authGuard` (CanActivate), `JwtTokenValidatorFilter` |
| **Interceptor** | Angular `csrfInterceptor` for all mutating HTTP requests |
| **Observer (Reactive)** | Angular `BehaviorSubject<AuthUserDto>` for reactive user state propagation across components |

### Key Architectural Decisions

- **Stateless JWT over Sessions** — eliminates server-side session storage, enabling horizontal scaling without sticky sessions.
- **Token Revocation via Caffeine Cache** — revoked tokens are held in an in-process TTL-bounded cache (60 min, up to 10 000 tokens), avoiding a database round-trip on every request.
- **`@Profile("!prod")` Auth Provider** — the non-prod authentication provider skips password verification for development speed, but is *never* active in production. The prod provider enforces BCrypt password comparison.
- **API Versioning by Media Type** — clients negotiate API version via the `Accept` header (`application/vnd.sanket+json;v=1.0`), keeping URL paths clean and version negotiation explicit.
- **Nginx as Single Public Entry Point** — in production, only port 80 (Nginx) is externally exposed. The backend and database ports are not published, reducing the attack surface.
- **JPA Auditing with `AuditorAware`** — the `AuditorAwareImpl` resolves the currently-authenticated user from the `SecurityContext`, automatically populating `createdBy` and `updatedBy` on every save.

---

## Technology Stack

### Backend

| Category | Technology | Version |
|---|---|---|
| Language | Java | 21 (LTS) |
| Framework | Spring Boot | 4.0.5 |
| Web | Spring Web MVC | via Boot |
| Security | Spring Security | via Boot |
| JWT | JJWT | 0.13.0 |
| ORM | Spring Data JPA / Hibernate | via Boot |
| Database | MySQL | 8.4 |
| Caching | Caffeine + Spring Cache | via Boot |
| Validation | Jakarta Validation | via Boot |
| AOP | Spring AOP / AspectJ | via Boot |
| Observability | Spring Actuator + OpenTelemetry | via Boot |
| API Docs | SpringDoc OpenAPI (Swagger UI) | 2.8.14 |
| Build | Maven | 3.x (wrapper) |
| Code Generation | Lombok | via Boot |

### Frontend

| Category | Technology | Version |
|---|---|---|
| Language | TypeScript | ~5.5.2 |
| Framework | Angular | 18.2 |
| HTTP Client | Angular `HttpClient` | via Angular |
| State Management | RxJS `BehaviorSubject` | ~7.8.0 |
| Routing | Angular Router | via Angular |
| Forms | Angular Reactive / Template Forms | via Angular |
| Testing | Karma + Jasmine | ~6.4 / ~5.2 |
| Build | Angular CLI / Vite | 18.2.8 |

### DevOps / Infrastructure

| Category | Technology |
|---|---|
| Containerisation | Docker (multi-stage builds) |
| Orchestration | Docker Compose (dev + prod override) |
| Web Server | Nginx 1.27-alpine |
| JDK Image | `eclipse-temurin:21-jdk-alpine` |
| Runtime Image | `eclipse-temurin:21-jre-alpine` |

---

## Project Structure

```
jobportal/                          ← Root workspace
├── docker-compose.yml              ← Development Docker Compose (all three services)
├── docker-compose.prod.yml         ← Production overrides (resource limits, no exposed ports)
│
├── jobportal/                      ← Spring Boot backend module
│   ├── Dockerfile                  ← 3-stage build: deps → builder → minimal runtime
│   ├── pom.xml                     ← Maven dependencies
│   └── src/main/
│       ├── java/com/sanket/jobportal/
│       │   ├── JobportalApplication.java        ← Entry point (@EnableCaching, @EnableJpaAuditing)
│       │   ├── aspects/                         ← AOP cross-cutting concerns
│       │   │   ├── LoggingAndPerformanceAspect  ← Method entry/exit + execution time
│       │   │   ├── ExceptionAuditAspect         ← AfterThrowing structured error logs
│       │   │   ├── LoginSuccessAuditAspect      ← AfterReturning login success events
│       │   │   └── RegisterValidationAspect     ← Before-advice for registration pre-checks
│       │   ├── audit/
│       │   │   └── AuditorAwareImpl             ← Resolves current user for JPA auditing
│       │   ├── auth/
│       │   │   └── AuthController               ← /auth/login, /auth/register, /auth/logout
│       │   ├── cache/
│       │   │   └── CaffeineCacheConfig          ← jobs, companies, roles, revokedTokens caches
│       │   ├── company/
│       │   │   ├── controller/CompanyController ← REST endpoints for companies
│       │   │   └── service/ICompanyService      ← Business logic interface + implementation
│       │   ├── config/web/
│       │   │   └── WebConfig                    ← API versioning + /api path prefix
│       │   ├── constants/ApplicationConstants   ← JWT keys, role names, status strings
│       │   ├── contact/                         ← Contact enquiry domain (CRUD + pagination)
│       │   ├── dto/                             ← Java record DTOs for all API payloads
│       │   ├── entity/                          ← JPA entities (BaseEntity audit fields)
│       │   ├── exception/
│       │   │   └── GlobalExceptionHandler       ← @RestControllerAdvice with trace ID injection
│       │   ├── job/                             ← Job posting + application domain
│       │   ├── otel/                            ← OpenTelemetry configuration
│       │   ├── repository/                      ← Spring Data JPA repositories
│       │   ├── security/
│       │   │   ├── JobPortalSecurityConfig      ← SecurityFilterChain, CORS, BCrypt
│       │   │   ├── PathsConfig                  ← Role-to-path mappings as Spring beans
│       │   │   ├── TokenRevocationService       ← Cache-backed JWT revocation
│       │   │   ├── filter/JwtTokenValidatorFilter ← OncePerRequestFilter JWT validation
│       │   │   └── util/JwtUtil                 ← JWT generation (profile-aware expiry)
│       │   └── user/                            ← User profile, saved jobs, applications domain
│       └── resources/
│           ├── application.properties           ← Default config (dev)
│           ├── application-prod.properties      ← Production overrides
│           ├── application-qa.properties        ← QA environment config
│           ├── jwt.properties                   ← JWT issuer, subject, expiry
│           └── sql/                             ← Schema + seed data SQL scripts
│
└── jobportal-ui/                   ← Angular 18 frontend module
    ├── Dockerfile                  ← 2-stage build: node builder → nginx:alpine runtime
    ├── nginx.conf                  ← Reverse proxy, security headers, gzip, asset caching
    └── src/app/
        ├── core/
        │   ├── auth/               ← (reserved for auth-related core logic)
        │   ├── config/api.config   ← Base URL + media type constants
        │   ├── guards/auth.guard   ← CanActivate role-based route guard
        │   ├── interceptors/       ← csrfInterceptor for POST/PUT/PATCH/DELETE
        │   ├── models/             ← TypeScript interfaces (auth, job, company, contact)
        │   └── services/           ← auth, company, contact, csrf, job, theme, user services
        └── layout/
            ├── admin-layout/       ← company-management, contact-list, user-search
            ├── employer-layout/    ← employer-job-list, job-create, employer-applications
            ├── jobseeker-layout/   ← profile, saved-jobs, applied-jobs
            └── public-layout/      ← companies, jobs, job-detail, login, register, contact
```

---

## Setup & Installation

### Prerequisites

| Tool | Minimum Version | Notes |
|---|---|---|
| Docker | 24+ | Docker Desktop or Docker Engine |
| Docker Compose | V2 plugin | Included with Docker Desktop |
| Node.js | 20 LTS | Only needed for local frontend dev |
| Java | 21 | Only needed for local backend dev |
| Maven | 3.9+ | Maven Wrapper (`mvnw`) included |

---

### Option A — Full Stack via Docker Compose (Recommended)

This is the fastest way to run the entire application locally with a single command.

**1. Clone the repository**

```bash
git clone https://github.com/SanketH17/jobportal-springboot-angular.git
cd jobportal-springboot-angular
```

**2. (Optional) Create a `.env` file** in the repository root to override defaults:

```dotenv
# .env — optional local overrides
DB_ROOT_PASSWORD=your_secure_password
DB_NAME=jobportal
DB_USERNAME=root
JWT_SECRET=your_minimum_32_char_secret_key
SHOW_SQL=false
```

> If no `.env` file is provided, the defaults in `docker-compose.yml` are used automatically.

**3. Start all services**

```bash
docker compose up --build
```

Docker Compose starts services in dependency order:
1. **MySQL** (`db`) — waits until healthy (mysqladmin ping)
2. **Spring Boot** (`backend`) — waits until `actuator/health` returns `UP`
3. **Angular / Nginx** (`frontend`) — waits until backend is healthy

| Service | URL |
|---|---|
| Frontend (Angular) | http://localhost |
| Backend API | http://localhost:8080/api |
| Swagger UI | http://localhost:8080/swagger-ui/index.html |
| Actuator Health | http://localhost:8080/jobportal/actuator/health |

**4. Stop all services**

```bash
docker compose down
```

To also remove the database volume:

```bash
docker compose down -v
```

---

### Option B — Local Development (Backend)

```bash
cd jobportal

# Start only the database via Docker (the backend Compose integration will handle it)
# OR run: docker compose up db -d

./mvnw spring-boot:run
```

The `spring-boot-docker-compose` dependency automatically starts/stops the `compose.yml` database container when the application starts and stops.

> The `compose.yml` inside `jobportal/` is used for the developer-convenience auto-lifecycle. The root `docker-compose.yml` is used for full-stack container orchestration.

**Environment Variables (local dev defaults)**

| Variable | Default | Description |
|---|---|---|
| `DATABASE_HOST` | `localhost` | MySQL host |
| `DATABASE_PORT` | `3307` | MySQL port (avoids conflict with local installs) |
| `DATABASE_NAME` | `jobportal` | Schema name |
| `DATABASE_USERNAME` | `root` | DB user |
| `DATABASE_PASSWORD` | `root` | DB password |
| `JWT_SECRET` | `jxgEQeXHuPq8VdbyYFNkANdudQ53YUn4` | ⚠️ Change in production |
| `APP_CORS_ALLOWED_ORIGINS` | `http://localhost:4200,http://localhost:5173` | Comma-separated allowed origins |
| `SPRING_PROFILES_ACTIVE` | *(none — default profile)* | Set to `prod` for production |

---

### Option C — Local Development (Frontend)

```bash
cd jobportal-ui
npm install
npm start
```

The Angular dev server starts at **http://localhost:4200**. It communicates directly with the Spring Boot backend at `http://localhost:8080/api` (configured in `src/environments/environment.ts`).

---

### Database Initialisation

The SQL schema and seed data scripts are provided at:

```
jobportal/src/main/resources/sql/
├── jobportal-schema.sql   ← Table definitions
└── jobportal-data.sql     ← Sample data (companies, users, roles, jobs)
```

By default, `spring.sql.init.mode=never`. To initialise a fresh schema, either:
- Import the SQL scripts manually into your MySQL instance, or
- Set `spring.sql.init.mode=always` and uncomment the schema/data locations in `application.properties` for a first run.

**Pre-seeded demo accounts:**

| Role | Email | Password |
|---|---|---|
| Admin | `admin@gmail.com` | `EazyBytes@1803` |
| Employer | `sanjana@gmail.com` | `EazyBytes@1803` |
| Job Seeker | `john@gmail.com` | `EazyBytes@1803` |

---

## Usage Guide

### Typical Workflows

#### Job Seeker Workflow

1. Register at `/register` — password is checked against HaveIBeenPwned at the API level.
2. Log in at `/login` — a JWT token is issued and stored in `localStorage`.
3. Browse companies at `/companies` and open jobs at `/jobs`.
4. Click a job to view full details at `/jobs/:id`, then click **Apply**.
5. Manage your profile (photo, resume, bio) at `/jobseeker/profile`.
6. Track applications at `/jobseeker/applications`.
7. Save/unsave jobs via `/jobseeker/saved-jobs`.

#### Employer Workflow

1. An Admin must first elevate your account to `ROLE_EMPLOYER` and assign your company.
2. Post new jobs at `/employer/jobs/new`.
3. Manage existing postings (status toggle) at `/employer/jobs`.
4. Review applicants at `/employer/jobs/:jobId/applications` — update status and add notes.

#### Admin Workflow

1. Log in with an admin account.
2. Manage companies at `/admin/companies` (CRUD).
3. Search a user by email at `/admin/users` and elevate them to Employer.
4. Handle contact tickets at `/admin/contacts` (sort, paginate, close).

---

## API Documentation

### Authentication

All secured endpoints require a `Bearer` token in the `Authorization` header:

```
Authorization: Bearer <jwt_token>
```

The token is obtained from the login endpoint and has a 24-hour TTL in development (1 hour in production).

### Content Negotiation / Versioning

The API uses media-type versioning. Include the following `Accept` header for all requests:

```
Accept: application/vnd.sanket+json;v=1.0
```

---

### Endpoint Reference

#### Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/login/public` | None | Authenticate and receive JWT |
| `POST` | `/api/auth/register/public` | None | Register as Job Seeker |
| `POST` | `/api/auth/logout` | Bearer | Revoke current JWT token |

**Login Request**
```json
POST /api/auth/login/public
Content-Type: application/json

{
  "username": "john@gmail.com",
  "password": "EazyBytes@1803"
}
```

**Login Response**
```json
{
  "status": "OK",
  "user": {
    "userId": 2,
    "name": "John Doe",
    "email": "john@gmail.com",
    "role": "ROLE_JOB_SEEKER"
  },
  "jwtToken": "eyJhbGciOiJIUzI1NiJ9..."
}
```

---

#### Companies

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/companies/public` | None | List all active companies |
| `GET` | `/api/companies/admin` | ADMIN | List all companies (including inactive) |
| `POST` | `/api/companies/admin` | ADMIN | Create a new company |
| `PUT` | `/api/companies/{id}/admin` | ADMIN | Update company details |
| `DELETE` | `/api/companies/{id}/admin` | ADMIN | Delete a company |

---

#### Jobs

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/jobs/employer` | EMPLOYER | Get all jobs for the employer's company |
| `POST` | `/api/jobs/employer` | EMPLOYER | Create a new job listing |
| `PATCH` | `/api/jobs/{jobId}/status/employer` | EMPLOYER | Update job status (`ACTIVE`, `DRAFT`, `CLOSED`) |
| `GET` | `/api/jobs/applications/{jobId}/employer` | EMPLOYER | Get applications for a specific job |
| `PATCH` | `/api/jobs/applications/employer` | EMPLOYER | Update an application's status and notes |

**Create Job Request**
```json
POST /api/jobs/employer
Authorization: Bearer <employer_token>
Content-Type: application/json

{
  "title": "Senior Java Developer",
  "location": "New York, NY",
  "workType": "HYBRID",
  "jobType": "FULL_TIME",
  "category": "Engineering",
  "experienceLevel": "SENIOR",
  "salaryMin": 120000,
  "salaryMax": 160000,
  "salaryCurrency": "USD",
  "salaryPeriod": "year",
  "description": "We are looking for...",
  "requirements": "5+ years Java experience...",
  "benefits": "Health, dental, 401k..."
}
```

---

#### Users (Job Seeker)

| Method | Path | Auth | Description |
|---|---|---|---|
| `PUT` | `/api/users/profile/jobseeker` | JOB_SEEKER | Create or update profile (multipart) |
| `GET` | `/api/users/profile/jobseeker` | JOB_SEEKER | Get profile data |
| `GET` | `/api/users/profile/picture/jobseeker` | JOB_SEEKER | Download profile picture (binary) |
| `GET` | `/api/users/profile/resume/jobseeker` | JOB_SEEKER | Download resume (binary, Content-Disposition) |
| `POST` | `/api/users/saved-jobs/{jobId}/jobseeker` | JOB_SEEKER | Save a job |
| `DELETE` | `/api/users/saved-jobs/{jobId}/jobseeker` | JOB_SEEKER | Unsave a job |
| `GET` | `/api/users/saved-jobs/jobseeker` | JOB_SEEKER | List saved jobs |
| `POST` | `/api/users/job-applications/{jobId}/jobseeker` | JOB_SEEKER | Apply for a job |
| `DELETE` | `/api/users/job-applications/{jobId}/jobseeker` | JOB_SEEKER | Withdraw application |
| `GET` | `/api/users/job-applications/jobseeker` | JOB_SEEKER | List all applications |

---

#### Users (Admin)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/users/search/admin?email=...` | ADMIN | Search user by email |
| `PATCH` | `/api/users/{userId}/role/employer/admin` | ADMIN | Elevate user to Employer |
| `PATCH` | `/api/users/{userId}/company/{companyId}/admin` | ADMIN | Assign company to Employer |

---

#### Contacts

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/contacts/public` | None | Submit a contact enquiry |
| `GET` | `/api/contacts/admin` | ADMIN | List all new contact messages |
| `GET` | `/api/contacts/sort/admin?sortBy=createdAt&sortDir=asc` | ADMIN | List with sorting |
| `GET` | `/api/contacts/page/admin?pageNumber=0&pageSize=10&sortBy=createdAt` | ADMIN | Paginated + sorted list |
| `PATCH` | `/api/contacts/{id}/status/admin` | ADMIN | Close a contact message |

---

### Error Response Format

All errors return a structured JSON payload with an OpenTelemetry trace ID for correlation:

```json
{
  "apiPath": "uri=/api/jobs/employer",
  "errorCode": "INTERNAL_SERVER_ERROR",
  "errorMessage": "An unexpected error occurred",
  "errorTime": "2026-06-02T10:30:00",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736"
}
```

Validation errors return a field-level map:

```json
{
  "title": "Job title is required",
  "salaryMin": "Minimum salary must be positive"
}
```

---

## Key Technical Highlights

### Security Architecture

- **BCrypt Password Encoding** — all passwords are hashed with BCrypt before persistence; plaintext is never stored.
- **HaveIBeenPwned Password Check** — the `CompromisedPasswordChecker` integration (`HaveIBeenPwnedRestApiPasswordChecker`) validates new passwords against the HaveIBeenPwned k-anonymity API at registration time.
- **JWT Token Validation Filter** — `JwtTokenValidatorFilter` (a `OncePerRequestFilter`) intercepts every request, validates the HMAC-SHA256 signature, checks the revocation cache, and populates the `SecurityContext`.
- **Token Revocation** — logout invalidates the JWT by placing it in a TTL-bounded Caffeine cache (`revokedTokens`, 60 min, max 10 000). Every subsequent request with that token is rejected before any business logic executes.
- **Role-Based Access Control** — `PathsConfig` externalises path-to-role mappings as named Spring beans, injected into the `SecurityFilterChain`. This keeps the security configuration clean and the path list testable in isolation.
- **Profile-Conditional Auth Provider** — `@Profile("!prod")` activates a relaxed authentication provider for development; in production the strict BCrypt-checking provider is the only one active.
- **Nginx Security Headers** — production Nginx enforces `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection`, `Referrer-Policy`, and `Permissions-Policy`.
- **CSRF Interceptor (Angular)** — the `csrfInterceptor` injects a CSRF token header on all `POST`, `PUT`, `PATCH`, and `DELETE` requests.

### Caching Strategy

Four Caffeine caches are configured with independent TTLs and size limits:

| Cache Name | TTL | Max Size | Purpose |
|---|---|---|---|
| `jobs` | 10 min (dev) / 5 min (prod) | 5000 | Active job listings |
| `companies` | 10 min (dev) / 5 min (prod) | 500 | Company records |
| `roles` | 1 day | 100 | Role lookups (rarely change) |
| `revokedTokens` | 60 min | 10 000 | JWT revocation blacklist |

This eliminates redundant database reads for the most frequently accessed read-only data.

### AOP Observability

Five aspects provide transparent cross-cutting behaviour with zero impact on business code:

| Aspect | Advice Type | Responsibility |
|---|---|---|
| `LoggingAndPerformanceAspect` | `@Around` | Logs method entry, arguments, exit, and wall-clock execution time |
| `ExceptionAuditAspect` | `@AfterThrowing` | Logs exception type, message, and method context on any thrown exception |
| `LoginSuccessAuditAspect` | `@AfterReturning` | Logs user email and role on successful authentication |
| `RegisterValidationAspect` | `@Before` | Pre-validates registration: compromised-password check + duplicate user detection |
| `LogAspect` | `@Around` / `@Before` | General structured logging aspect |

### API Versioning

Spring Boot 4's `ApiVersionConfigurer` is configured to parse the version from the `Accept` header's media type:

```
Accept: application/vnd.sanket+json;v=1.0
```

This allows clean URL paths (no `/v1/` prefix) while enabling future non-breaking API evolution. Controllers opt into versioning via the `version` attribute on mapping annotations (e.g., `@GetMapping(path = "/public", version = "1.0")`).

### JPA Auditing

`BaseEntity` is a `@MappedSuperclass` extended by all entities. It automatically populates four audit columns on every INSERT/UPDATE:

| Column | Populated By |
|---|---|
| `CREATED_AT` | `@CreationTimestamp` + `@CreatedDate` |
| `CREATED_BY` | `@CreatedBy` → `AuditorAwareImpl` → `SecurityContextHolder` |
| `UPDATED_AT` | `@UpdateTimestamp` + `@LastModifiedDate` |
| `UPDATED_BY` | `@LastModifiedBy` → `AuditorAwareImpl` |

### Performance Optimisations

- **`hibernate.default_batch_fetch_size=50`** — reduces N+1 queries on lazy associations by batching `IN` clause fetches.
- **Hibernate batch fetching on `Company.jobs`** — `@BatchSize` on the jobs collection for efficient company-with-jobs queries.
- **Named JPQL Queries** — `Company.fetchCompaniesWithJobsByStatus` uses `JOIN FETCH` to load companies and their jobs in a single query.
- **Named Native Query** — also available as a native SQL equivalent, demonstrating both JPQL and native query approaches.
- **Nginx gzip** — all JSON, CSS, JS, and font responses are gzip-compressed (level 6) before transmission.
- **Nginx static asset caching** — Angular production build output (content-hashed filenames) is cached for 1 year with `Cache-Control: public, immutable`.

### Containerisation

**Backend Dockerfile (3-stage):**
1. `deps` stage — resolves Maven dependencies offline (cached layer).
2. `builder` stage — compiles the application and extracts layered JAR.
3. `runtime` stage — minimal `eclipse-temurin:21-jre-alpine` image with a non-root `appuser`, `UseContainerSupport` JVM flags, and `MaxRAMPercentage=75.0`.

**Frontend Dockerfile (2-stage):**
1. `builder` stage — `node:20-alpine` with `npm ci` + `ng build --configuration=production`.
2. `runtime` stage — `nginx:1.27-alpine` serving from `/usr/share/nginx/html`.

---

## Development Workflow

### Build

```bash
# Backend
cd jobportal
./mvnw clean package -DskipTests

# Frontend
cd jobportal-ui
npm run build -- --configuration=production
```

### Run Locally

```bash
# Backend (starts Docker DB automatically via spring-boot-docker-compose)
cd jobportal
./mvnw spring-boot:run

# Frontend dev server
cd jobportal-ui
npm start
```

### Code Quality

- **Lombok** eliminates boilerplate getters/setters/constructors — all entity fields are accessed through generated methods.
- **Jakarta Validation** annotations on DTOs and controller parameters enforce input correctness at the boundary.
- **Java Records** are used for all request/response DTOs, providing immutability and concise syntax.
- **Interface-first Services** (`IJobService`, `IUserService`, `ICompanyService`) decouple the controller layer from implementation details and facilitate mocking in tests.
- **`@RequiredArgsConstructor`** and constructor injection (over field injection) are used throughout, making dependencies explicit and testable.

### Swagger / OpenAPI

Interactive API documentation is available at:

```
http://localhost:8080/swagger-ui/index.html
```

The raw OpenAPI spec is at `/api/v3/api-docs`.

---

## Testing

### Testing Strategy

The project follows a layered testing approach:

- **Unit Tests** — service layer logic, utility methods
- **Integration Tests** — controller + service + repository slices against an in-memory or test database

### Running Tests

```bash
# Run all backend tests
cd jobportal
./mvnw test

# Run frontend tests
cd jobportal-ui
npm test
```

### Test Configuration

Spring Boot test dependencies used:
- `spring-boot-starter-data-jpa-test` — JPA slice tests
- `spring-boot-starter-webmvc-test` — MVC slice tests (`MockMvc`)

Frontend tests use Karma + Jasmine with Chrome headless.

---

## Deployment

### Production Deployment (Docker Compose)

The production setup uses `docker-compose.prod.yml` as an override that:
- Sets `restart: always` on all services.
- **Removes all externally published ports** on the database and backend (only Nginx on port 80 is public).
- Enforces `SPRING_PROFILES_ACTIVE=prod` (1-hour JWT TTL, SQL logging disabled).
- Enforces required environment variables with fail-fast validation (`:?` syntax).
- Applies memory resource limits (backend: 512 MB, db: 512 MB, frontend: 64 MB).

**Deploy command:**

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

**Required production environment variables:**

```dotenv
DB_ROOT_PASSWORD=<strong_password>
DB_NAME=jobportal
DB_USERNAME=<db_user>
DB_PASSWORD=<db_password>
JWT_SECRET=<minimum_32_character_random_secret>
APP_CORS_ALLOWED_ORIGINS=https://yourdomain.com
```

### Environment Profiles

| Profile | JWT Expiry | SQL Logging | Docker Compose Auto-Start | CORS Origins |
|---|---|---|---|---|
| `default` (dev) | 24 h | true | true | localhost:4200, localhost:5173 |
| `qa` | 24 h | true | false | localhost:5173, qa.jobportal.sanket.com |
| `prod` | 1 h | false | false | localhost, jobportal.sanket.com |

### Health Checks

Both the backend and frontend containers expose health check endpoints consumed by Docker Compose for dependency-ordered startup:

| Service | Health Check |
|---|---|
| Backend | `GET /jobportal/actuator/health` → `{"status":"UP"}` |
| Frontend (Nginx) | `GET /health` → `200 OK` |
| Database | `mysqladmin ping -h 127.0.0.1 --silent` |

---

## Screenshots / Demo

> *Screenshots and demo GIFs to be added here.*

| View | Preview |
|---|---|
| Companies Listing | *(screenshot placeholder)* |
| Job Search & Filter | *(screenshot placeholder)* |
| Job Detail & Apply | *(screenshot placeholder)* |
| Job Seeker Profile | *(screenshot placeholder)* |
| Employer Job Management | *(screenshot placeholder)* |
| Admin Dashboard | *(screenshot placeholder)* |
| Dark Mode | *(screenshot placeholder)* |

---

## Future Enhancements

| Priority | Feature |
|---|---|
| High | Full-text search across job listings (Elasticsearch or MySQL FULLTEXT index) |
| High | Email notifications on application status changes (Spring Mail / SendGrid) |
| High | Refresh token flow to extend session without re-login |
| Medium | Job recommendations based on job seeker profile (category + experience matching) |
| Medium | Admin analytics dashboard (applications per day, top companies, active users) |
| Medium | Company profile pages with public job listing aggregation |
| Medium | Real-time notifications via WebSocket (Spring WebSocket / SockJS) |
| Low | OAuth2 / Social login (Google, LinkedIn) |
| Low | Resume parsing to auto-populate profile fields |
| Low | Multi-language support (i18n) |
| Low | Kubernetes Helm chart for cloud-native deployment |

---

## Contribution Guidelines

Contributions are welcome. Please follow the workflow below.

### Getting Started

1. **Fork** the repository on GitHub.
2. **Clone** your fork locally.
3. **Create a feature branch** from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   ```
4. Implement your changes following the coding standards below.
5. **Commit** with a descriptive message:
   ```bash
   git commit -m "feat: add email notification on application status change"
   ```
6. **Push** your branch and open a **Pull Request** against `main`.

### Branching Strategy

| Branch Prefix | Purpose |
|---|---|
| `feature/` | New functionality |
| `fix/` | Bug fixes |
| `refactor/` | Code restructuring without behaviour change |
| `docs/` | Documentation updates |
| `chore/` | Build, tooling, dependency updates |

### Coding Standards

**Backend (Java)**
- Follow existing package structure — place new business domains in their own package with `controller/` and `service/` sub-packages.
- Use Java `record` types for new DTOs.
- Prefer constructor injection (`@RequiredArgsConstructor`) over field injection.
- Service classes must implement an interface.
- Add `@Valid` to all controller method parameters accepting request bodies.
- Do not catch exceptions in the service layer unless you are enriching them — let `GlobalExceptionHandler` handle them.

**Frontend (Angular / TypeScript)**
- Follow existing component structure — new views go under the appropriate layout sub-directory (`admin-layout/`, `employer-layout/`, etc.).
- Use Angular's reactive forms for all forms with validation.
- All HTTP calls go through a dedicated service class in `core/services/`.
- Route-protect pages with `authGuard` and the appropriate `data.roles` array.

### Pull Request Process

1. Ensure all tests pass (`./mvnw test` and `npm test`).
2. Keep PRs focused on a single concern — large PRs are hard to review.
3. Update the `README.md` if your change adds or modifies a feature, endpoint, or configuration.
4. A reviewer must approve the PR before merging.

---

## Author

<div align="center">

### Sanket Harvande

*Full-Stack Software Engineer | Java · Spring Boot · Angular · Cloud-Native*

[![GitHub](https://img.shields.io/badge/GitHub-SanketH17-181717?style=for-the-badge&logo=github)](https://github.com/SanketH17)

</div>

This project was built to demonstrate production-grade full-stack engineering skills including:

- **Backend Architecture** — Spring Boot 4, layered architecture, AOP, JWT security, caching, observability
- **Frontend Engineering** — Angular 18, reactive patterns, role-based routing, custom interceptors
- **DevOps** — Multi-stage Docker builds, Docker Compose dev/prod environments, Nginx reverse proxy
- **Database Design** — Relational schema with full JPA auditing, named queries, batch optimisation
- **Security** — BCrypt, HaveIBeenPwned API, JWT revocation, CORS, security headers

---

## License

This project is licensed under the **MIT License**.

```
MIT License

Copyright (c) 2026 Sanket Harvande

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

<div align="center">

*Built with Java 21 · Spring Boot 4 · Angular 18 · MySQL 8.4 · Docker*

</div>
