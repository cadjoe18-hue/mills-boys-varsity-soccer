-- Mills Boys Varsity Soccer — Supabase Production Schema, Auth & RLS
-- Paste this entire file into Supabase Dashboard → SQL Editor → Run

-- 1. Admin Profiles & Roles (Super Admin vs Editor)
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  email text not null unique,
  role text not null check (role in ('super_admin', 'editor')),
  title text not null default 'Team Staff',
  status text not null default 'invited' check (status in ('active', 'invited')),
  created_at timestamptz not null default now()
);

-- Helper functions for Row-Level Security
create or replace function public.is_team_admin()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.admin_users
    where lower(email) = lower(auth.jwt() ->> 'email')
      and status = 'active'
  );
$$;

create or replace function public.is_super_admin()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.admin_users
    where lower(email) = lower(auth.jwt() ->> 'email')
      and role = 'super_admin'
      and status = 'active'
  );
$$;

-- Automatically activate invited admins OR make the very first account the founding Super Admin
create or replace function public.claim_admin_access(display_name text default null)
returns public.admin_users
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  caller_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  existing_admin public.admin_users;
  admin_count int;
begin
  if caller_id is null or caller_email = '' then
    return null;
  end if;

  -- 1. Check if this email already exists in admin_users (active or invited)
  select * into existing_admin
  from public.admin_users
  where lower(email) = caller_email
  limit 1;

  if found then
    update public.admin_users
    set auth_user_id = caller_id,
        status = 'active',
        name = coalesce(nullif(trim(display_name), ''), name)
    where id = existing_admin.id
    returning * into existing_admin;
    return existing_admin;
  end if;

  -- 2. If NO admins exist yet, make this first account the founding Super Admin!
  select count(*) into admin_count from public.admin_users;
  if admin_count = 0 then
    insert into public.admin_users (auth_user_id, name, email, role, title, status)
    values (
      caller_id,
      coalesce(nullif(trim(display_name), ''), split_part(caller_email, '@', 1)),
      caller_email,
      'super_admin',
      'Site Founder (Super Admin)',
      'active'
    )
    returning * into existing_admin;
    return existing_admin;
  end if;

  -- 3. Otherwise not authorized yet (must be invited by a Super Admin)
  return null;
end;
$$;

grant execute on function public.claim_admin_access(text) to authenticated;

-- 2. Team Settings
create table if not exists public.team_settings (
  id int primary key default 1 check (id = 1),
  team_name text not null default 'Millis Boys Varsity Soccer',
  school_name text not null default 'Millis High School',
  subtitle text not null default 'Official Team Hub — Schedules, Match Film & Highlights',
  primary_color text not null default '#8B2331',
  logo_url text not null default '/mills-logo.png',
  home_field_name text not null default 'Millis High School',
  home_field_address text not null default '245 Plain Street, Millis, MA 02054'
);

insert into public.team_settings (id) values (1) on conflict (id) do nothing;

-- 3. Seasons
create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  is_active boolean not null default false,
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.seasons add column if not exists is_completed boolean not null default false;

insert into public.seasons (label, is_active)
values ('2026–27', true)
on conflict (label) do nothing;

-- 4. Players (Privacy-Conscious: First Name + Last Initial, No Photos)
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  first_name text not null,
  last_initial char(1) not null,
  jersey_number int not null,
  position text not null check (position in ('GK', 'DEF', 'MID', 'FWD')),
  grad_year int not null,
  is_captain boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. Matches / Schedule
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  opponent text not null,
  date date not null,
  time text not null default '16:00',
  location text not null,
  home_away text not null check (home_away in ('Home', 'Away', 'Neutral')),
  competition text not null default 'League' check (competition in ('League', 'Non-League', 'Tournament', 'Playoff')),
  status text not null default 'Upcoming' check (status in ('Upcoming', 'Final', 'Postponed')),
  mills_score int,
  opponent_score int,
  notes text,
  created_at timestamptz not null default now()
);

-- 6. Video Clips (Hybrid: External Links + Direct Uploads)
create table if not exists public.video_clips (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  match_id uuid references public.matches(id) on delete set null,
  title text not null,
  description text,
  category text not null check (category in ('Goals', 'Saves', 'Highlights', 'Full Game')),
  source_type text not null check (source_type in ('youtube', 'hudl', 'veo', 'gdrive', 'upload', 'other')),
  url text not null,
  file_name text,
  duration text,
  date date not null,
  player_ids uuid[] not null default '{}',
  featured boolean not null default false,
  uploaded_by text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.admin_users enable row level security;
alter table public.team_settings enable row level security;
alter table public.seasons enable row level security;
alter table public.players enable row level security;
alter table public.matches enable row level security;
alter table public.video_clips enable row level security;

-- Drop old policies if re-running script cleanly
drop policy if exists "Public read settings" on public.team_settings;
drop policy if exists "Public read seasons" on public.seasons;
drop policy if exists "Public read players" on public.players;
drop policy if exists "Public read matches" on public.matches;
drop policy if exists "Public read clips" on public.video_clips;
drop policy if exists "Admins manage matches" on public.matches;
drop policy if exists "Admins manage clips" on public.video_clips;
drop policy if exists "Super admins manage admins" on public.admin_users;
drop policy if exists "Admins can view admin list" on public.admin_users;
drop policy if exists "Super admins manage settings" on public.team_settings;
drop policy if exists "Super admins manage seasons" on public.seasons;
drop policy if exists "Super admins manage players" on public.players;

-- Public Read Policies (Website Visitors)
create policy "Public read settings" on public.team_settings for select using (true);
create policy "Public read seasons" on public.seasons for select using (true);
create policy "Public read players" on public.players for select using (true);
create policy "Public read matches" on public.matches for select using (true);
create policy "Public read clips" on public.video_clips for select using (true);

-- Editor & Super Admin Write Policies (Schedules & Clips)
create policy "Admins manage matches" on public.matches for all using (public.is_team_admin()) with check (public.is_team_admin());
create policy "Admins manage clips" on public.video_clips for all using (public.is_team_admin()) with check (public.is_team_admin());

-- Super Admin Only Policies (Users, Seasons, Roster, Branding)
create policy "Super admins manage admins" on public.admin_users for all using (public.is_super_admin()) with check (public.is_super_admin());
create policy "Admins can view admin list" on public.admin_users for select using (public.is_team_admin());
create policy "Super admins manage settings" on public.team_settings for all using (public.is_super_admin()) with check (public.is_super_admin());
create policy "Super admins manage seasons" on public.seasons for all using (public.is_super_admin()) with check (public.is_super_admin());
create policy "Super admins manage players" on public.players for all using (public.is_super_admin()) with check (public.is_super_admin());

-- Storage Bucket for Direct Short Clip Uploads (up to 50MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clips', 'clips', true, 52428800, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do nothing;

drop policy if exists "Public read clips bucket" on storage.objects;
drop policy if exists "Admins upload clips bucket" on storage.objects;
drop policy if exists "Admins delete clips bucket" on storage.objects;

create policy "Public read clips bucket" on storage.objects for select using (bucket_id = 'clips');
create policy "Admins upload clips bucket" on storage.objects for insert with check (bucket_id = 'clips' and public.is_team_admin());
create policy "Admins delete clips bucket" on storage.objects for delete using (bucket_id = 'clips' and public.is_team_admin());
