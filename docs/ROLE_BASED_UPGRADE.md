# SKILLNEX Role-Based Workspace Upgrade

This upgrade preserves the existing application and adds role-specific navigation and dedicated workspace pages for Student, Job Seeker, Employer, Mentor and Administrator accounts.

## Added role workspaces
- Student: Learning Progress, Career Goals, Project Showcase, Mentorship Requests.
- Job Seeker: My Applications, Saved Jobs, Interview Calendar, Job Search Tracker.
- Employer: Company Profile, Job Management, Applicant Pipeline, Interview Scheduler, Recruitment Reports.
- Mentor: Mentor Profile, Mentorship Requests, Availability Calendar, My Mentees, Knowledge Sharing.
- Administrator: Employer Verification, Job Moderation, Learning Management, Community Moderation, AI Usage Monitoring, Platform Analytics, Audit Logs.
- Common: My Profile, Notification Center, Help & Support.

## Existing features retained
Authentication, registration, social sign-in entry points, email verification, password reset, existing role navigation, recruitment hub, CV Studio, Portfolio Builder, existing feature modules, user management, role permissions, settings and API routes are retained.

## Important implementation note
The newly added role workspace pages provide dedicated navigation, page descriptions, metric placeholders, section layouts and quick-action UI. They are frontend workspace scaffolds. Their live metrics, persistence, booking, moderation, report exports and AI operations require the corresponding backend endpoints and service integrations before production use. Existing connected modules continue to use their existing APIs.

## Run
1. Start PostgreSQL and configure `backend/.env` using `.env.example`.
2. Install dependencies in the root/backend/frontend as documented in README.
3. Run the backend and frontend development servers.
