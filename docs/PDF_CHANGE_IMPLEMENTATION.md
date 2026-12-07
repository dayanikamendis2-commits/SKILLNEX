# SKILLNEX – Proposal and Screenshot Upgrade Notes

This document records the changes in the 7 December 2026 upgrade package. The source basis is `SKILLNEX_Project_Proposal(3).pdf` and the detailed role-workspace requirements supplied with it.

## Preserved foundation

- Existing React + TypeScript + Vite web application and Express + TypeScript API.
- Existing JWT authentication, account registration, email verification / password recovery routes, OAuth callback support and the five user roles.
- Added authenticated password change from Settings → Security with current-password verification, new-password confirmation and a separate email-based setup flow for OAuth-only accounts. The Settings screen does not display development reset URLs.
- Existing PostgreSQL / Prisma user, job, application, saved-job, interview, job-alert, workspace, audit and public-portfolio data structures.
- Existing CV Studio, Portfolio Builder, Career Development, Recruitment Hub, user management, role permissions, settings and responsive shell.
- Existing uploaded job/application documents are validated as PDF, PNG, JPEG or ZIP, maximum 5 MB each, up to 3 files per upload; API checks file signatures.

## Changes in this package

### Role-specific workspaces

- Added Employer: Internship Management, Candidate Shortlisting, Saved Candidates.
- Added Mentor: Mentor Discovery, Session Scheduler, Session History, Reviews & Feedback.
- Added Admin: Notifications Management.
- Added authenticated, account-scoped create / edit / delete and partial case-insensitive search to role-specific workspace record pages.
- Reworked Career DNA into a seven-step assessment wizard: Personal Interests, Education Background, Current Skills, Preferred Career Areas, Work Preferences, Career Goals and an answer-based summary report.
- Added role-scoped module allow-lists for the new workspace records in the backend and frontend guards against manually entering another role's workspace URLs.
- Added role-specific dashboard metrics for Student, Job Seeker, Employer and Mentor accounts; Admin dashboard retains system-level user metrics.
- Connected the common My Profile page to the authenticated profile settings form.
- Routed Job Seeker applications, saved jobs and interview calendar pages to the existing PostgreSQL-backed recruitment tabs; added an application-stage timeline.
- Routed Employer job management, applicant pipeline, interview scheduler, candidate shortlisting and saved-candidate entry points to existing recruitment workflows.

### Portfolio Builder – screenshot direction

- Added a six-template gallery: Modern Personal Website, Picto Portfolio, Professional, Gradient, Glass and Dev Terminal.
- Added accent color selection, typography selection and a subtle preview-animation option.
- Kept the left-side editing experience and live preview; portfolio content and design choices are saved through the existing `/api/portfolio/me` endpoint.
- Preserved existing project, education, experience, skills, certificates, achievements, languages, interests, volunteering and public-link fields.

### Jobs & Internships – screenshot direction

- Extended job advertisements with category, experience level, education level, vacancy count, internship duration and allowance.
- Added salary, experience and education filters to the existing case-insensitive job search, alongside location, work mode and employment type filters.
- Added employer job-post editing, including validation and retained uploaded attachments; added a dedicated internship tab using the existing internship employment type.
- Added a Settings → Security password-change form for password accounts and a separate email-based setup flow for OAuth-only accounts. The Settings screen does not display development reset URLs.
- Preserved job detail popup, apply flow, profile prefill / refresh, saved jobs, CV / portfolio links, social links and attachments.
- Added an additive Prisma migration: `20261207000000_job_post_details`.

## Apply database update safely

Back up the PostgreSQL database first. From `backend`, run:

```powershell
npx prisma migrate status
npx prisma migrate deploy
npx prisma generate
```

If the migration status reports a failed or divergent migration, stop and reconcile the existing migration history before applying the new migration. Do not reset a database that contains user records.

## Validation performed

- Parsed/transpiled all TypeScript and TSX source files successfully using the installed TypeScript compiler's transpilation API.
- `npm install` could not complete in the build environment because the npm registry was unreachable (`EAI_AGAIN`).
- Therefore a full dependency-resolved TypeScript type-check, Vite production build, Prisma client generation, database migration execution and end-to-end browser test were **not** completed in this environment.

## Known integrations still required for production

The proposal includes capabilities that cannot be honestly described as live without their respective providers and workflows. This package does not include:

- A configured Python / FastAPI AI service or provider credentials for real AI career recommendations, CV analysis, job compatibility scoring, skill-gap inference, roadmap generation or generative communication.
- Live AI voice / video mock interviews or automated speech / facial analysis.
- Real-time Socket.IO messaging or notification delivery worker; SMTP must be configured for email delivery.
- Full mentor booking with availability conflict checks, participant notifications and session lifecycle.
- Full platform-wide employer verification, job moderation, community moderation and course publishing workflows with dedicated domain models and review permissions. Their role pages currently persist account-scoped workspace records.
- Secure object storage for uploaded files; current recruitment upload records are stored with the application data payload.
- React Native / Expo Android and iOS applications.
- Production automated test suite, deployment configuration, monitoring and backup automation.

AI match or analysis results must remain clearly identified as unavailable until a real service is configured. AI outputs are decision-support only and must not automatically select or reject candidates.
