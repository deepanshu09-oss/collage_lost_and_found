-- =====================================================================
-- CampusFind — Complete Supabase PostgreSQL Schema, RLS & Storage
-- Run this script once in your Supabase SQL Editor.
-- =====================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  student_id text not null,
  role text not null default 'student' check (role in ('student', 'incharge')),
  department text default 'General',
  preferred_zone text default 'Library',
  points integer not null default 0,
  items_found integer not null default 0,
  items_returned integer not null default 0,
  current_streak integer not null default 0,
  reputation_level text not null default 'Campus Helper',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. ITEMS TABLE (Lost & Found Reports)
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('lost', 'found')),
  status text not null default 'active' check (status in ('active', 'claimed', 'returned', 'archived')),
  title text not null,
  description text default '',
  category text not null,
  color_name text not null,
  color_hex text not null,
  brand_marks text default '',
  condition text default 'Good',
  campus_zone text not null,
  location_detail text default '',
  lat double precision not null,
  lng double precision not null,
  event_time timestamptz not null default now(),
  image_url text,
  is_urgent boolean not null default false,
  tagged_incharge boolean not null default false,
  incharge_name text,
  handover_status text not null default 'with_finder' check (handover_status in ('with_finder', 'submitted_desk', 'returned', 'n_a')),
  verification_question text default '',
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reporter_name text not null,
  reporter_student_id text not null,
  matched_item_id uuid references public.items(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. SIGHTINGS TABLE ("I saw this / Found it")
create table if not exists public.sightings (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reporter_name text not null,
  campus_zone text not null,
  note text not null,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now()
);

-- 4. CLAIMS TABLE (Verification & Handover Codes)
create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  claimant_id uuid not null references public.profiles(id) on delete cascade,
  claimant_name text not null,
  claimant_student_id text not null,
  verification_answer text not null,
  handover_code text,
  status text not null default 'pending' check (status in ('pending', 'code_issued', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. ALERTS TABLE (Campus Broadcasts & Nearby Urgent Alerts)
create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  severity text not null default 'urgent' check (severity in ('urgent', 'nearby', 'info')),
  campus_zone text not null default 'All Campus',
  item_id uuid references public.items(id) on delete set null,
  lat double precision,
  lng double precision,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_by_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. CERTIFICATES TABLE (Milestone Appreciation Certificates)
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  student_id text not null,
  milestone_points integer not null,
  points_at_issue integer not null,
  reputation_level text not null,
  verification_code text not null unique,
  issued_at timestamptz not null default now(),
  incharge_signer text not null default 'Campus Lost & Found Incharge',
  unique(user_id, milestone_points)
);

-- 7. NOTIFICATIONS TABLE
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  target_role text check (target_role in ('student', 'incharge', 'all')),
  title text not null,
  body text not null,
  kind text not null default 'info',
  related_item_id uuid references public.items(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- INDEXES
create index if not exists idx_items_type_status on public.items(type, status);
create index if not exists idx_items_zone on public.items(campus_zone);
create index if not exists idx_items_created_at on public.items(created_at desc);
create index if not exists idx_claims_item_id on public.claims(item_id);
create index if not exists idx_sightings_item_id on public.sightings(item_id);
create index if not exists idx_alerts_active on public.alerts(is_active, created_at desc);
create index if not exists idx_profiles_points on public.profiles(points desc);

-- HELPER FUNCTION TO CHECK INCHARGE ROLE
create or replace function public.is_incharge()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'incharge'
  );
$$;

-- ENABLE ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.sightings enable row level security;
alter table public.claims enable row level security;
alter table public.alerts enable row level security;
alter table public.certificates enable row level security;
alter table public.notifications enable row level security;

-- RLS POLICIES: PROFILES
create policy "Public leaderboard & profile read"
  on public.profiles for select
  using (true);

create policy "Users insert own student profile"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'student');

create policy "Users update own non-privileged profile fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- RLS POLICIES: ITEMS
create policy "Authenticated & public can view items"
  on public.items for select
  using (true);

create policy "Authenticated users create own items"
  on public.items for insert
  with check (auth.uid() = reporter_id);

create policy "Reporters or Incharge can update items"
  on public.items for update
  using (auth.uid() = reporter_id or public.is_incharge());

create policy "Reporters or Incharge can delete items"
  on public.items for delete
  using (auth.uid() = reporter_id or public.is_incharge());

-- RLS POLICIES: SIGHTINGS
create policy "Anyone can view sightings"
  on public.sightings for select
  using (true);

create policy "Authenticated users can add sightings"
  on public.sightings for insert
  with check (auth.uid() = reporter_id);

-- RLS POLICIES: CLAIMS
create policy "Claimants, item owners, and Incharge view claims"
  on public.claims for select
  using (
    auth.uid() = claimant_id
    or public.is_incharge()
    or exists (
      select 1 from public.items
      where items.id = claims.item_id and items.reporter_id = auth.uid()
    )
  );

create policy "Authenticated users can submit claims"
  on public.claims for insert
  with check (auth.uid() = claimant_id);

create policy "Incharge updates claims"
  on public.claims for update
  using (public.is_incharge());

-- RLS POLICIES: ALERTS
create policy "Anyone can view active alerts"
  on public.alerts for select
  using (true);

create policy "Incharge creates & updates alerts"
  on public.alerts for insert
  with check (public.is_incharge());

create policy "Incharge updates alerts"
  on public.alerts for update
  using (public.is_incharge());

-- RLS POLICIES: CERTIFICATES
create policy "Anyone can verify certificates"
  on public.certificates for select
  using (true);

-- RLS POLICIES: NOTIFICATIONS
create policy "Users see own or broadcast notifications"
  on public.notifications for select
  using (
    user_id = auth.uid()
    or target_role = 'all'
    or (target_role = 'incharge' and public.is_incharge())
    or (target_role = 'student' and auth.uid() is not null)
  );

create policy "Users mark own notifications read"
  on public.notifications for update
  using (user_id = auth.uid() or public.is_incharge());

-- REALTIME PUBLICATION
alter publication supabase_realtime add table public.items;
alter publication supabase_realtime add table public.alerts;
alter publication supabase_realtime add table public.sightings;
alter publication supabase_realtime add table public.claims;
alter publication supabase_realtime add table public.notifications;

-- STORAGE BUCKET FOR ITEM IMAGES
insert into storage.buckets (id, name, public)
values ('item-images', 'item-images', true)
on conflict (id) do nothing;

create policy "Public read item images"
  on storage.objects for select
  using (bucket_id = 'item-images');

create policy "Authenticated upload item images"
  on storage.objects for insert
  with check (bucket_id = 'item-images' and auth.role() = 'authenticated');
