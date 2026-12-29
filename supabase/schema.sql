-- Run in a fresh Supabase project. Public reads are published-only.
create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.portfolio_projects (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(title) between 1 and 180),
  client text not null default '',
  period text not null default '',
  category text not null default 'work' check (category in ('work','additional','music')),
  sort_order integer not null default 0 check (sort_order >= 0),
  contributions jsonb not null default '[]'::jsonb check (jsonb_typeof(contributions)='array'),
  links jsonb not null default '[]'::jsonb check (jsonb_typeof(links)='array'),
  credits text not null default '',
  published boolean not null default false
);
-- Compatible with the first preview schema; preserves existing projects.
alter table public.portfolio_projects add column if not exists credits text not null default '';
alter table public.portfolio_projects drop constraint if exists portfolio_projects_category_check;
alter table public.portfolio_projects add constraint portfolio_projects_category_check check (category in ('work','additional','music'));
create table if not exists public.portfolio_profile (
  id text primary key check (id='main'),
  content jsonb not null check (jsonb_typeof(content)='object')
);
alter table public.portfolio_profile enable row level security;
revoke all on public.portfolio_profile from anon, authenticated;
grant select on public.portfolio_profile to anon, authenticated;
grant update on public.portfolio_profile to authenticated;
drop policy if exists "Read public profile" on public.portfolio_profile;
drop policy if exists "Manage profile" on public.portfolio_profile;
create policy "Read public profile" on public.portfolio_profile for select to anon,authenticated using (true);
create policy "Manage profile" on public.portfolio_profile for update to authenticated
  using (exists (select 1 from public.portfolio_admins where user_id=(select auth.uid())))
  with check (exists (select 1 from public.portfolio_admins where user_id=(select auth.uid())));
alter table public.portfolio_admins enable row level security;
alter table public.portfolio_projects enable row level security;
revoke all on public.portfolio_admins from anon, authenticated;
revoke all on public.portfolio_projects from anon, authenticated;
grant select on public.portfolio_admins to authenticated;
grant select on public.portfolio_projects to anon, authenticated;
grant insert,update,delete on public.portfolio_projects to authenticated;
drop policy if exists "Read own admin membership" on public.portfolio_admins;
drop policy if exists "Read published projects" on public.portfolio_projects;
drop policy if exists "Manage projects" on public.portfolio_projects;
create policy "Read own admin membership" on public.portfolio_admins for select to authenticated using (user_id=(select auth.uid()));
create policy "Read published projects" on public.portfolio_projects for select to anon,authenticated using (published);
create policy "Manage projects" on public.portfolio_projects for all to authenticated
  using (exists (select 1 from public.portfolio_admins where user_id=(select auth.uid())))
  with check (exists (select 1 from public.portfolio_admins where user_id=(select auth.uid())));
-- After creating the single admin user in Auth, use their UUID:
-- insert into public.portfolio_admins(user_id) values ('ADMIN_USER_UUID');
