# SKILLNEX Portfolio Builder Upgrade — 2026-12-08

## Existing implementation retained
- Kept the existing `/portfolio` route, `CareerStudio` component, `PublicPortfolio` page, and `PublicPortfolio` Prisma model.
- Kept the existing CV Studio mode and its version-management workflow in the same component.
- Kept the existing six portfolio templates, accent colors, font selection, animation preference, draft/publish flow, public slug, and profile/project content.

## Portfolio Builder improvements
- Added a portfolio overview with publication status, public view count, profile completion, and auto-save state.
- Added automatic saving after edits, with a manual save/publish action retained.
- Added section ordering controls; the selected order is used in both the preview and published page.
- Added desktop, tablet, and mobile preview widths.
- Added profile photo URL, project category, thumbnail URL, GitHub URL, and live demo URL fields. Existing project `link` values remain supported for backward compatibility.
- Added a portfolio quality checklist and a copy-public-link action.
- Added public view counting through the published portfolio endpoint.
- Added request size, project-count, and HTTP/HTTPS URL validation to the portfolio save endpoint.
- Added backend role checks so only STUDENT, JOB_SEEKER, and MENTOR accounts can manage a portfolio; each user continues to access only their own portfolio.

## Database migration
Run the following from the backend folder after updating the files:

```powershell
npx prisma migrate deploy
npx prisma generate
```

The migration adds `views INTEGER NOT NULL DEFAULT 0` to `PublicPortfolio`; existing portfolio records are preserved.

## Important implementation boundaries
- The current project does not contain an AI provider/service integration for portfolio text generation. The quality checklist is guidance only and is not represented as AI-generated content.
- Profile and project images are currently accepted as image URLs. File upload/storage is not configured in this project, so this upgrade does not pretend to upload or store image files.
- Section ordering uses accessible move-up/move-down controls rather than drag-and-drop.
- Public view counts count requests to the published portfolio endpoint; repeated visits or refreshes can increment the count.
