# HOSUK LEE — portfolio redesign
Static, dependency-free editorial portfolio + link-based project CMS. Vercel serves the site and the single config function. No uploaded project photos/videos, no media copying. Published posts are embedded from their own platform when supported; other URLs are direct links. Providers may disable embeds; every item includes its original link.

## Preview
Deploy this branch on Vercel as a preview, framework preset **Other**, with no build command, output directory repository root. /admin/ is a clearly labeled local-browser demo until Supabase is set up. Its edits do not affect the public site.

## Production setup
1. Create a Supabase project. Run `supabase/schema.sql` once in the SQL editor, then `supabase/seed.sql` to seed the project list.
2. In Supabase Auth, create the owner user (use their chosen email/password; disable public signup). Copy that user's UUID and insert it into `public.portfolio_admins` using the SQL editor. Do not put passwords in this repository.
3. Add Vercel environment variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (the public publishable/legacy anon key, NOT service role or secret key). Redeploy. A production site reads published rows from Supabase. Login on /admin/ to manage its rows. Drafts are protected by RLS.
4. Confirm anonymous readers cannot see drafts or modify data, and authenticated non-admins cannot write. Test create, edit, order, publish, unpublish, delete, at least one supported embed and the outbound fallback link. Confirm mobile responsiveness and exact project link targets.
5. Review Vercel preview before merging, then production deployment uses the same existing custom domain.

The included work text is a starting point derived from the user's CV and can be updated in admin. Missing media links are intentionally left blank. Existing repository history remains intact.
