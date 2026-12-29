# HOSUK LEE — portfolio redesign
Static, dependency-free editorial portfolio + link-based project CMS. Vercel serves the site and the single config function. No uploaded project photos/videos, no media copying. Published posts are embedded from their own platform when supported; other URLs are direct links. Providers may disable embeds; every item includes its original link.

## Preview
Deploy this branch on Vercel as a preview, framework preset **Other**, with no build command, output directory repository root. /admin/ is accessible by direct URL only. It displays a password prompt and remains locked until Supabase is configured. There is no unauthenticated demo or local editing mode.

## Production setup
1. Create a Supabase project. Run `supabase/schema.sql` in the SQL editor, then `supabase/seed.sql` to seed the project list.
2. In Supabase Auth, create the owner user with email `ho6ixx@gmail.com` (the admin uses this fixed account behind the password-only form) and a strong password. Disable public signup. Copy that user's UUID and insert it into `public.portfolio_admins` using the SQL editor. Do not put passwords in this repository.
3. Add Vercel environment variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (the public publishable/legacy anon key, NOT service role or secret key). Redeploy. A production site reads published rows from Supabase. Login on /admin/ with the password to manage its rows and the profile. Drafts and writes are protected by RLS.
4. Confirm anonymous readers cannot see drafts or modify data, and authenticated non-admins cannot write. Test create, edit, order, publish, unpublish, delete, at least one supported embed and the outbound fallback link. Confirm mobile responsiveness and exact project link targets.
5. Review Vercel preview before merging, then production deployment uses the same existing custom domain.

The included work and profile text is derived from the latest attached CV and detailed resume and can be updated in admin. Missing media links are intentionally left blank. Existing repository history remains intact.
