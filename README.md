# SKILLNEX — AI-Powered Career Development & Professional Growth Platform

SKILLNEX is a responsive career-development platform starter built from the supplied project proposal. This upgraded build includes a monochrome interface, centered authentication, an expanded 16-module workspace, administrator user management, role overview and account settings.

## Technology
- Frontend: React, TypeScript, Vite, React Router, Lucide React
- Backend: Node.js, Express, TypeScript
- Database: PostgreSQL with Prisma ORM
- Authentication: JWT and bcrypt password hashing
- Email: Nodemailer (SMTP configuration required)
- Styling: Responsive custom CSS, black / white / grey theme

## Prerequisites
- Node.js 20+
- npm
- PostgreSQL 15+

## 1. Configure the backend
From the project root:

```powershell
cd backend
copy .env.example .env
```

Edit `backend/.env` locally. Set your own PostgreSQL password and a long random JWT secret. Example:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5433/skillnex_bw?schema=public"
JWT_SECRET="replace-with-a-long-random-secret"
PORT=5000
CLIENT_URL="http://localhost:5173"
```

If PostgreSQL is running on another port, use that port in `DATABASE_URL`. Do not commit `.env` or real credentials.

## 2. Install and initialize the backend

```powershell
npm install
npx prisma generate
npx prisma migrate status
npx prisma migrate deploy
npm run seed
npm run dev
```

The seed creates the initial administrator:
- Email: `admin@skillnex.local`
- Password: `ChangeMe123!`

Change the default password after the first login. Keep the backend terminal running.

## 3. Start the frontend
Open a second terminal at the project root:

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## Included capabilities

### Authentication and account management
- Centered, responsive login, registration, forgot-password and reset-password pages
- Remember Me
- JWT authentication and bcrypt password hashing
- Email verification and logged-out password recovery flows (SMTP required for delivery)
- Settings → Security in-session password change with current-password verification; OAuth-only accounts request a secure email password-setup link
- Administrator user management: create, edit, assign existing roles, activate/deactivate accounts
- Existing roles: Administrator, Student, Job Seeker, Employer and Mentor
- Roles & Permissions overview
- Sidebar Sign Out and responsive navigation

### Proposal-aligned workspace modules
- AI Career DNA & Career Guidance
- Jobs & Internships
- AI Job Compatibility
- AI CV & Resume Studio
- AI Skill Gap Analyzer
- AI Career Roadmap
- AI Mock Interview Lab
- Learning & Development Center
- Professional Portfolio Builder
- Digital Skill Passport
- Career Market Insights
- Professional Communication Studio
- Mentor Connect & Professional Community
- Employer & Recruitment Management
- Administration foundations and Career Analytics

Core career modules and the role-specific workspaces use authenticated PostgreSQL-backed workspace records. Each signed-in user can create, edit, search and delete their own records. Recruitment jobs, applications, saved jobs, alerts and interviews use dedicated Prisma models and API workflows. Role-specific workspace records are private to the owning account; they are not a substitute for a full multi-user moderation or scheduling workflow.

### Settings
- Profile draft fields
- Monochrome appearance preferences, compact layout and contrast preferences
- Notification preferences
- Current password, new password and confirmation form in Settings → Security
- Security and session guidance
- Privacy and profile visibility preferences
- Language, time zone and date format preferences

Profile fields are saved through the authenticated profile API. Appearance and some preference toggles remain browser-local. Account export/deletion and server-side preference synchronization still need backend implementation.

## Important implementation notes
This ZIP is an expanded web-platform upgrade, not a production-complete delivery of every proposal capability. The supplied proposal specifies a separate Python/FastAPI AI service, React Native mobile app, real-time communication, secure object storage, full mentor booking, credential verification and platform-wide moderation. Those external services and workflows are not included as live integrations in this build.

AI-related pages provide input and record-management workspaces. They clearly indicate that live AI analysis, scoring and generation require a configured AI service and provider credentials; no simulated AI results are presented as real analysis.

The user-management, workspace, job, application, saved-job, interview, job-alert and portfolio APIs are database-backed. Some newly added role-specific pages are account-scoped record workspaces rather than complete cross-user business workflows. Before production, complete dedicated company verification, moderation, mentor booking, notification delivery, credential verification and analytics services; configure SMTP and AI providers; move uploaded base64 documents to secure object storage; add automated tests, stronger audit coverage and deployment secrets.

## Existing API
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `POST /api/auth/change-password` (authenticated)
- `POST /api/auth/verify-email`
- `GET /api/auth/me`
- `GET /api/users` (Admin)
- `POST /api/users` (Admin)
- `PATCH /api/users/:id` (Admin)
- `DELETE /api/users/:id` (Admin; soft deactivates)
- `GET /api/dashboard/summary`
- `GET/POST /api/workspace/:module`
- `PUT/DELETE /api/workspace/:module/:id`
- `GET/POST /api/jobs` and job/application workflow routes
- `GET/PUT /api/portfolio/me` and `GET /api/portfolio/public/:slug`
- `GET /api/health`

## Security
Never upload `.env` files, database passwords, SMTP credentials or JWT secrets to GitHub. Replace the seeded administrator password before using the app beyond local development.

## Recruitment Hub (added in this build)
- Employer job creation and editing with draft/publish status, category, salary range, work mode, employment type, experience, education, vacancy count, internship duration / allowance, skills and closing date.
- Job discovery, partial case-insensitive keyword search, location / work mode / employment / salary / experience / education filters, saved jobs and application submission for Student / Job Seeker accounts.
- Candidate application tracking and employer applicant inbox with status updates.
- Interview scheduling and interview list.
- Job-alert search preferences (notification delivery requires a notification worker and configured SMTP provider).
- ATS-style CV text review using transparent skill-keyword comparison. It is an assistive checklist, not a certified ATS score or AI hiring decision.
- Recruitment records are stored in PostgreSQL through Prisma, not browser localStorage.

### Database update
The Prisma schema includes jobs, applications, saved jobs, interviews, job-alert preferences, OAuth provider identity fields and the additional job advertisement fields. This ZIP includes the additive migration `20261207000000_job_post_details`. Back up your database first, then from `backend` run:

```powershell
npx prisma migrate status
npx prisma migrate deploy
npx prisma generate
```

If `migrate status` reports a failed or divergent migration, stop and resolve the migration history before applying updates. Do not run `prisma migrate reset` or delete existing records.

### Portfolio and role-workspace updates
- Career DNA now uses a seven-step assessment wizard (interests, education, skills, preferred career areas, work preferences, goals and answer-based report).
- Portfolio Builder now includes a six-template gallery, accent-color selection, typography selection, subtle preview animation toggle and a live preview. Portfolio content and theme settings are saved with the existing portfolio record.
- Role-specific Student, Job Seeker, Employer, Mentor and Admin workspace pages now support authenticated create / edit / delete records and case-insensitive partial search. Pages that map to existing job and application APIs open the relevant recruitment tabs.
- Added an additive Prisma migration for job category, experience level, education level, vacancy count, internship duration and allowance fields.
- Job advertisement and application uploads accept PDF, PNG, JPEG and ZIP; maximum 5 MB per file and up to 3 files per upload. The API validates file signatures as well as MIME types.

### Google and Facebook sign-in setup
Create OAuth applications in the Google Cloud Console and Meta for Developers. Add these callback URLs to the provider configuration:
- Google: `http://localhost:5000/api/auth/google/callback`
- Facebook: `http://localhost:5000/api/auth/facebook/callback`

Set the credentials in `backend/.env` (never commit this file):

```env
API_PUBLIC_URL="http://localhost:5000"
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
FACEBOOK_APP_ID="your-facebook-app-id"
FACEBOOK_APP_SECRET="your-facebook-app-secret"
```

For production, change `API_PUBLIC_URL` and `CLIENT_URL` to your HTTPS deployment domains and register the matching HTTPS callback URLs with both providers. Social sign-in buttons return a clear configuration error until valid credentials are supplied.


## Latest workspace enhancements
- Role-specific dashboard content and role-filtered sidebar navigation for all five account types.
- Employer recruitment overview counters.
- Employer-owned vacancy status controls backed by an authenticated API endpoint.
- Existing visual theme, component styling and responsive shell retained.
- See `docs/PROJECT_SCOPE.md` for implemented functionality and remaining service-integration boundaries.


## Database-backed workspaces and role permissions
All career workspace records are stored per signed-in user in PostgreSQL. The backend validates the module name, checks the caller's role and any administrator-configured permission override, and scopes updates/deletes to the record owner. The Administrator > Roles & Permissions screen saves per-role View/Create/Update/Delete overrides in PostgreSQL. Permission changes and workspace mutations create audit log entries.

For a fresh local development database, after setting `DATABASE_URL` run:

```powershell
npx prisma generate
npx prisma migrate status
npx prisma migrate deploy
npm run seed
```

For an existing database, make a PostgreSQL backup before applying schema changes. `prisma db push` updates the development schema to match the Prisma models; it is not a substitute for a reviewed production migration. For production, generate and review a Prisma migration, test it against a staging backup, and then deploy it.

## Google sign-in
Google OAuth account creation and sign-in are implemented using the Google OAuth 2.0 authorization-code flow. They cannot complete until you create a Google OAuth web client and configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `API_PUBLIC_URL`, and the exact callback URL in Google Cloud Console. Local callback: `http://localhost:5000/api/auth/google/callback`. Keep the client secret server-side and never commit `.env`.

## Honest implementation boundary
This ZIP is a substantially upgraded full-stack development build, not a claim that every proposal feature is production-complete. Live generative AI requires an AI provider/service and API credentials; mobile apps, Socket.IO messaging, secure object storage, QR credential verification, full audit-log administration, and several specialized workflows still require implementation and external configuration. The existing AI pages clearly identify this boundary rather than fabricating AI output. Use HTTPS, strong production secrets, SMTP, backups, monitoring, security review and tested migrations before public deployment.


## Existing data and feature preservation
The previous browser-local records for each module are retained in local storage. On the first visit to that module after signing in, if the matching PostgreSQL workspace is empty, the application attempts to import those records into the signed-in account. The original browser copy is not deleted. Recruitment records continue to use the existing PostgreSQL job/application tables and routes.

## CV & Portfolio Studio (free, no AI dependency)

The CV Studio now saves a structured CV profile in the authenticated user's `cv-studio` workspace records. Users can edit their contact details, summary, education, experience, skills and certifications, preview the document, and use the browser print dialog to save it as PDF.

The Portfolio Builder stores a structured profile in the `PublicPortfolio` table. A user can save a draft or publish it and share `/portfolio/<slug>`. Public visitors can read only published portfolios; editing and publishing require the user's authenticated session. Portfolio data is user-owned and is deleted when the account is deleted. No AI API key or paid generation service is required for these features.

### Apply the portfolio database change

From the project root, run:

```bash
cd backend
npx prisma generate
npx prisma migrate deploy
```

For a local development database where you do not use migrations yet, `npx prisma db push` also applies the updated Prisma schema. Do not run both approaches against a production database without following your normal migration process.

The frontend must be deployed with SPA fallback enabled so direct visits to `/portfolio/<slug>` are served by `index.html`. Set `VITE_API_URL` to the deployed API base URL (including `/api`) and configure the backend `CLIENT_URL` to the frontend origin. Public portfolio links use the current frontend origin, so a production custom domain is reflected automatically.

## 02 December 2026 upgrade

See [`docs/UPGRADE_20261202.md`](docs/UPGRADE_20261202.md) for the recruitment details/application workflow, upload validation, profile synchronization, career-studio improvements and safe database update steps.

After extracting this ZIP, back up your existing database, then from `backend` run `npx prisma db push` followed by `npx prisma generate`. Do not run `prisma migrate reset`.

## Existing-page UI improvements
The latest UI refinement keeps the existing pages and adds a more consistent responsive workspace design. Dashboard activity snapshots read available workspace records from the authenticated API. Existing record workspaces now provide case-insensitive search, status filters, date sorting, and list/card views. Job discovery includes location, work-mode, employment-type and sorting filters. CV Studio supports named saved CV versions, and Portfolio Builder exposes the available professional layout templates. See `docs/UI_PAGE_IMPROVEMENTS.md` for the scope and remaining integration boundaries.
