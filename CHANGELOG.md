# CreatorIndex changelog

## 2.0 — Dashboard, discovery & comparison

- Added a live Creator Pulse dashboard with fastest daily subscriber gains, most-viewed channels, and recently added creators.
- Added a dedicated Discover page with text search, country filtering, and sorting by subscribers, views, videos, and daily growth.
- Added a Creator Comparison page for side-by-side subscriber, view, video, and daily growth metrics.
- Expanded navigation to Overview, Discover, Compare, Rankings, and Admin.
- Added responsive card, comparison, and dashboard layouts.
- Kept existing Supabase tables and creator records; no database migration is required for these frontend features.
- Retained profile links throughout the new pages.
- Restored ordinary number formatting after removing the broken rolling-digit markup in the previous repair.

## Bug fixes

- Corrected a malformed creator-profile script line that could leave the profile stuck on its loading state.
- Repaired malformed profile metric markup and removed the broken rolling-digit renderer that produced repeated digit strings.
- Checked the updated frontend JavaScript files for syntax errors; fixed a comparison-page syntax issue found during validation.
