# SKILLNEX Role-Based UI Upgrade

## Included changes

- Added feature-focused page layouts for Career DNA, Job Compatibility, CV Studio, Skill Gap Analyzer, Career Roadmap, Mock Interview Lab, Learning Center, Portfolio Builder, Digital Skill Passport, Career Market Insights, Communication Studio, Mentor Connect, Employer workspace, and Professional Community.
- Connected the Jobs & Internships navigation page to the existing recruitment workflow rather than a generic record form.
- Added role-based frontend route guards for role-specific module paths while retaining the existing backend permission checks and APIs.
- Added an authenticated `POST /api/auth/change-password` endpoint. It verifies the current password, rejects weak/reused passwords, hashes the new password, and clears outstanding password-reset tokens.
- Added Settings > Security password-change form with Current Password, New Password, Confirm New Password, and Update Password.
- Kept the existing sign-in, registration, OAuth, email verification, recruitment, user management, permissions, and workspace record APIs.

## Honest implementation notes

- Feature-specific UI layouts do not imply every advanced integration is active. AI-generated career guidance, AI feedback, live job-market feeds, CV file parsing, and automated recommendation scores still require their respective provider/data integrations. The UI labels these limitations rather than presenting sample values as real AI results.
- The current employer and mentor workflow pages reuse the project's existing recruitment/workspace APIs. Dedicated appointment booking, public portfolio publishing, course delivery, and full community moderation may need additional database models and endpoints before they can be considered complete.
- Google OAuth-only accounts have no local password hash. The change-password endpoint returns a clear response for those accounts; password changes must be handled through the linked identity provider until a secure provider re-authentication flow is implemented.
- Install dependencies and run the project build on the development machine before deployment. A full build could not be completed in this environment because package installation did not finish.

## Run

1. Preserve the existing `.env` files and database. Do not replace them with the `.env.example` placeholders.
2. In `backend`, run `npm install`, `npx prisma generate`, then `npm run dev`.
3. In `frontend`, run `npm install`, then `npm run dev`.
4. Test each account role and verify that direct URL access and API requests respect backend permissions.
