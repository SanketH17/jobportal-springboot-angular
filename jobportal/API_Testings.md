# Job Portal API Testing Guide

This document lists all APIs in the project and a recommended, sequential Postman flow to test each endpoint without missing any.

## Base URL and versioning
- Base URL: `http://localhost:8080/api`
- Media type (versioned): `application/vnd.sanket+json;v=1.0`

## Common headers
- `Accept: application/vnd.sanket+json;v=1.0`
- For POST/PUT/PATCH (JSON): `Content-Type: application/vnd.sanket+json;v=1.0`
- For multipart profile upload: `Content-Type: multipart/form-data`
- For secured endpoints: `Authorization: Bearer <jwt>`
- For POST/PUT/PATCH with CSRF enabled: `<csrfHeaderName>: <csrfToken>` (from `/api/csrf-token/public`)

## Seeded users (from code comment)
- Admin: `admin@gmail.com` / `EazyBytes@1803`
- Employer: `sanjana@gmail.com` / `EazyBytes@1803`
- Job Seeker: `john@gmail.com` / `EazyBytes@1803`

## Environment variables (recommended in Postman)
- `baseUrl` = `http://localhost:8080/api`
- `mediaType` = `application/vnd.sanket+json;v=1.0`
- `csrfToken`, `csrfHeaderName`
- `adminToken`, `employerToken`, `jobSeekerToken`
- `companyId`, `userId`, `jobId`, `contactId`

## 1) Public endpoints (no auth required)

### 1.1 Get CSRF token
- Method: `GET`
- URL: `{{baseUrl}}/csrf-token/public`
- Save response values:
  - `csrfToken = token`
  - `csrfHeaderName = headerName`

### 1.2 Register job seeker
- Method: `POST`
- URL: `{{baseUrl}}/auth/register/public`
- Body:
```json
{
  "name": "John Tester",
  "email": "john.tester@gmail.com",
  "mobileNumber": "9876543210",
  "password": "Test@1234"
}
```

### 1.3 Login (job seeker)
- Method: `POST`
- URL: `{{baseUrl}}/auth/login/public`
- Body:
```json
{
  "username": "john.tester@gmail.com",
  "password": "Test@1234"
}
```
- Save: `jobSeekerToken = jwtToken`

### 1.4 Get public companies
- Method: `GET`
- URL: `{{baseUrl}}/companies/public`

### 1.5 Post contact message
- Method: `POST`
- URL: `{{baseUrl}}/contacts/public`
- Body:
```json
{
  "email": "visitor@gmail.com",
  "message": "I want to know more about pricing.",
  "name": "Visitor User",
  "subject": "Pricing Inquiry",
  "userType": "Other"
}
```

### 1.6 Logging test
- Method: `GET`
- URL: `{{baseUrl}}/logging/public`

## 2) Admin flow

### 2.1 Login (admin)
- Method: `POST`
- URL: `{{baseUrl}}/auth/login/public`
- Body:
```json
{
  "username": "admin@gmail.com",
  "password": "EazyBytes@1803"
}
```
- Save: `adminToken = jwtToken`

### 2.2 Create company (admin)
- Method: `POST`
- URL: `{{baseUrl}}/companies/admin`
- Headers: `Authorization: Bearer {{adminToken}}` and CSRF header
- Body:
```json
{
  "name": "Acme Corp",
  "logo": "https://example.com/logo.png",
  "industry": "Software",
  "size": "100-500",
  "rating": 4.5,
  "locations": "Pune, Mumbai",
  "founded": 2012,
  "description": "Enterprise SaaS company",
  "employees": 350,
  "website": "https://acme.example.com"
}
```

### 2.3 Get companies (admin)
- Method: `GET`
- URL: `{{baseUrl}}/companies/admin`
- Headers: `Authorization: Bearer {{adminToken}}`
- Save: `companyId` from first item

### 2.4 Update company (admin)
- Method: `PUT`
- URL: `{{baseUrl}}/companies/{{companyId}}/admin`
- Headers: `Authorization: Bearer {{adminToken}}` and CSRF header
- Body:
```json
{
  "id": {{companyId}},
  "name": "Acme Corp Updated",
  "logo": "https://example.com/logo2.png",
  "industry": "Software",
  "size": "100-500",
  "rating": 4.7,
  "locations": "Pune, Mumbai",
  "founded": 2012,
  "description": "Updated description",
  "employees": 360,
  "website": "https://acme.example.com"
}
```

### 2.5 Search user by email (admin)
- Method: `GET`
- URL: `{{baseUrl}}/users/search/admin?email=john.tester@gmail.com`
- Headers: `Authorization: Bearer {{adminToken}}`
- Save: `userId`

### 2.6 Elevate to employer (admin)
- Method: `PATCH`
- URL: `{{baseUrl}}/users/{{userId}}/role/employer/admin`
- Headers: `Authorization: Bearer {{adminToken}}` and CSRF header

### 2.7 Assign company to employer (admin)
- Method: `PATCH`
- URL: `{{baseUrl}}/users/{{userId}}/company/{{companyId}}/admin`
- Headers: `Authorization: Bearer {{adminToken}}` and CSRF header

### 2.8 Get contacts (admin)
- Method: `GET`
- URL: `{{baseUrl}}/contacts/admin`
- Headers: `Authorization: Bearer {{adminToken}}`
- Save: `contactId` from first item

### 2.9 Get contacts sorted (admin)
- Method: `GET`
- URL: `{{baseUrl}}/contacts/sort/admin?sortBy=createdAt&sortDir=desc`
- Headers: `Authorization: Bearer {{adminToken}}`

### 2.10 Get contacts paged (admin)
- Method: `GET`
- URL: `{{baseUrl}}/contacts/page/admin?pageNumber=0&pageSize=5&sortBy=createdAt&sortDir=asc`
- Headers: `Authorization: Bearer {{adminToken}}`

### 2.11 Close contact (admin)
- Method: `PATCH`
- URL: `{{baseUrl}}/contacts/{{contactId}}/status/admin`
- Headers: `Authorization: Bearer {{adminToken}}` and CSRF header

### 2.12 Delete company (admin)
- Method: `DELETE`
- URL: `{{baseUrl}}/companies/{{companyId}}/admin`
- Headers: `Authorization: Bearer {{adminToken}}` and CSRF header

## 3) Employer flow

### 3.1 Login (employer)
- Method: `POST`
- URL: `{{baseUrl}}/auth/login/public`
- Body:
```json
{
  "username": "john.tester@gmail.com",
  "password": "Test@1234"
}
```
- Save: `employerToken = jwtToken`

### 3.2 Get employer jobs
- Method: `GET`
- URL: `{{baseUrl}}/jobs/employer`
- Headers: `Authorization: Bearer {{employerToken}}`

### 3.3 Create job (employer)
- Method: `POST`
- URL: `{{baseUrl}}/jobs/employer`
- Headers: `Authorization: Bearer {{employerToken}}` and CSRF header
- Body:
```json
{
  "title": "Java Backend Engineer",
  "companyId": {{companyId}},
  "location": "Pune",
  "workType": "Onsite",
  "jobType": "Full-time",
  "category": "Engineering",
  "experienceLevel": "Mid",
  "salaryMin": 600000,
  "salaryMax": 900000,
  "salaryCurrency": "INR",
  "salaryPeriod": "YEAR",
  "description": "Build REST APIs with Spring Boot.",
  "requirements": "3+ years Java, Spring, SQL",
  "benefits": "Health insurance, flexible hours",
  "featured": true,
  "urgent": false,
  "remote": false,
  "status": "ACTIVE"
}
```
- Save: `jobId = id` from response

### 3.4 Update job status (employer)
- Method: `PATCH`
- URL: `{{baseUrl}}/jobs/{{jobId}}/status/employer`
- Headers: `Authorization: Bearer {{employerToken}}` and CSRF header
- Body:
```json
{
  "status": "CLOSED"
}
```

### 3.5 Get job applications for a job (employer)
- Method: `GET`
- URL: `{{baseUrl}}/jobs/applications/{{jobId}}/employer`
- Headers: `Authorization: Bearer {{employerToken}}`

### 3.6 Update job application (employer)
- Method: `PATCH`
- URL: `{{baseUrl}}/jobs/applications/employer`
- Headers: `Authorization: Bearer {{employerToken}}` and CSRF header
- Body:
```json
{
  "jobId": {{jobId}},
  "userId": {{userId}},
  "status": "SHORTLISTED",
  "remarks": "Good profile"
}
```

## 4) Job seeker profile + saved jobs

### 4.1 Create or update profile (job seeker)
- Method: `PUT`
- URL: `{{baseUrl}}/users/profile/jobseeker`
- Headers: `Authorization: Bearer {{jobSeekerToken}}` and CSRF header
- Content-Type: `multipart/form-data`
- Form fields:
  - `profile` (text/json):
```json
{
  "name": "John Tester",
  "email": "john.tester@gmail.com",
  "mobileNumber": "9876543210",
  "headline": "Backend Engineer",
  "summary": "Java + Spring Boot developer",
  "location": "Pune"
}
```
  - `profilePicture` (file, optional)
  - `resume` (file, optional)

### 4.2 Get profile (job seeker)
- Method: `GET`
- URL: `{{baseUrl}}/users/profile/jobseeker`
- Headers: `Authorization: Bearer {{jobSeekerToken}}`

### 4.3 Get profile picture (job seeker)
- Method: `GET`
- URL: `{{baseUrl}}/users/profile/picture/jobseeker`
- Headers: `Authorization: Bearer {{jobSeekerToken}}`

### 4.4 Get resume (job seeker)
- Method: `GET`
- URL: `{{baseUrl}}/users/profile/resume/jobseeker`
- Headers: `Authorization: Bearer {{jobSeekerToken}}`

### 4.5 Save a job (job seeker)
- Method: `POST`
- URL: `{{baseUrl}}/users/saved-jobs/{{jobId}}/jobseeker`
- Headers: `Authorization: Bearer {{jobSeekerToken}}` and CSRF header

### 4.6 Unsave a job (job seeker)
- Method: `DELETE`
- URL: `{{baseUrl}}/users/saved-jobs/{{jobId}}/jobseeker`
- Headers: `Authorization: Bearer {{jobSeekerToken}}` and CSRF header

### 4.7 Get saved jobs (job seeker)
- Method: `GET`
- URL: `{{baseUrl}}/users/saved-jobs/jobseeker`
- Headers: `Authorization: Bearer {{jobSeekerToken}}`

## 5) Job seeker applications

### 5.1 Apply for a job (job seeker)
- Method: `POST`
- URL: `{{baseUrl}}/users/job-applications/jobseeker`
- Headers: `Authorization: Bearer {{jobSeekerToken}}` and CSRF header
- Body:
```json
{
  "jobId": {{jobId}},
  "coverLetter": "I am interested in this role.",
  "resumeUrl": "https://example.com/resume.pdf"
}
```

### 5.2 Withdraw an application (job seeker)
- Method: `DELETE`
- URL: `{{baseUrl}}/users/job-applications/{{jobId}}/jobseeker`
- Headers: `Authorization: Bearer {{jobSeekerToken}}` and CSRF header

### 5.3 Get job seeker applications
- Method: `GET`
- URL: `{{baseUrl}}/users/job-applications/jobseeker`
- Headers: `Authorization: Bearer {{jobSeekerToken}}`

## 6) Notes and troubleshooting
- If you change roles or company assignment, re-login to get a new JWT.
- If you get `Employer not found`, confirm the JWT `email` claim matches the user in the database and the app was restarted after auth changes.
- For 403 errors, confirm the correct role token and CSRF header are present.
