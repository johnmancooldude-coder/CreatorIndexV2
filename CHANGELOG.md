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

## 3.0 — The Creator Era

- Added a dedicated Trending page for top-viewed videos, recent uploads, and fastest-growing creators.
- Added a Creator Ecosystem page for collaboration records, community posts, and career milestones.
- Expanded creator profiles with video uploads, collaborations, community posts, and milestones.
- Added an admin Content Studio to publish video records, collaborations, community updates, and milestones.
- Added an additive Supabase migration for video, collaboration, post, and milestone tables with public-read/admin-write RLS policies.
- Added automatic subscriber milestone awards at 1K, 10K, 100K, 1M, 10M, 50M, and 100M subscribers, including a backfill for existing channels.
- Added automatic creator video-count and view-total synchronization when video records are inserted, updated, or deleted.
- Existing creators and historical snapshots are preserved; run `creatorindex_3_upgrade.sql` once in Supabase SQL Editor before using the new 3.0 content features.
