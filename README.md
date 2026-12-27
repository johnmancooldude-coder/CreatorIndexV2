# CreatorIndex

A centralized YouTube creator ranking database inspired by the structure and navigation of DIDDY Demon List. This is a separate project from the old CreatorIndex simulator.

## Stack
- Static HTML/CSS/JavaScript frontend
- Supabase Postgres database
- Supabase Auth for the private admin panel
- GitHub Pages hosting

## Setup
1. Create a Supabase project.
2. Open the Supabase SQL Editor and run `supabase_schema.sql`.
3. In Supabase Authentication, create your administrator user.
4. Copy that user's UUID from Authentication and run:
   `insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');`
5. Put your Supabase project URL and anon/publishable key in `config.js`.
6. Enable GitHub Pages for the repository's main branch, root folder.

Only user IDs explicitly inserted into `admin_users` can write creator data. Public visitors can read the leaderboard. Never put a Supabase service_role key in browser code.

## Pages
- `index.html`: public rankings and database overview
- `admin.html`: private creator management
- `supabase_schema.sql`: database and row-level security setup

Historical statistics tables are included as the foundation for creator profile and timeline pages in the next build phase.
