-- ============================================================================
-- PCBUILDER BACKEND - INITIAL SCHEMA & RLS POLICIES (SUPABASE / POSTGRESQL)
-- ============================================================================

-- 1. Enable required extensions
create extension if not exists "pgcrypto";

-- 2. Enum for Hardware Component Categories
do $$ begin
  create type public.hardware_category as enum (
    'CPU',
    'MOTHERBOARD',
    'RAM',
    'GPU',
    'STORAGE',
    'PSU',
    'CASE',
    'COOLER'
  );
exception
  when duplicate_object then null;
end $$;

-- 3. Hardware Catalog Table (Polymorphic specs via JSONB + GIN index)
create table if not exists public.hardware_components (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  brand text not null,
  category public.hardware_category not null,
  price_usd numeric(10, 2) not null check (price_usd >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  specs jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Invariant: JSONB specs.category must match the column category
  constraint specs_category_matches_column check (
    (specs ->> 'category') = category::text
  )
);

-- Indexes for fast catalog filtering and JSONB spec queries (e.g., socket, ramStandard)
create index if not exists idx_hardware_components_category_price
  on public.hardware_components (category, price_usd asc);

create index if not exists idx_hardware_components_brand
  on public.hardware_components (lower(brand));

create index if not exists idx_hardware_components_in_stock
  on public.hardware_components (category)
  where stock > 0;

create index if not exists idx_hardware_components_specs_gin
  on public.hardware_components using gin (specs jsonb_path_ops);

-- Auto-update updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_hardware_components_updated_at on public.hardware_components;
create trigger trg_hardware_components_updated_at
  before update on public.hardware_components
  for each row
  execute function public.set_updated_at();

-- 4. Shared Builds Table (Immutable snapshots identified by short share_code)
create table if not exists public.shared_builds (
  id uuid primary key default gen_random_uuid(),
  share_code varchar(16) not null unique,
  owner_id uuid references auth.users(id) on delete set null,
  build_snapshot jsonb not null,
  total_price_usd numeric(10, 2) not null check (total_price_usd >= 0),
  is_compatible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_shared_builds_share_code
  on public.shared_builds (share_code);

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.hardware_components enable row level security;
alter table public.shared_builds enable row level security;

-- Public read access to catalog
drop policy if exists "Public can read hardware catalog" on public.hardware_components;
create policy "Public can read hardware catalog"
  on public.hardware_components
  for select
  to anon, authenticated
  using (true);

-- Only admins (via app_metadata.role = 'admin') or service_role can mutate catalog
drop policy if exists "Admins can manage hardware catalog" on public.hardware_components;
create policy "Admins can manage hardware catalog"
  on public.hardware_components
  for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Public read access to shared builds by code
drop policy if exists "Public can read shared builds" on public.shared_builds;
create policy "Public can read shared builds"
  on public.shared_builds
  for select
  to anon, authenticated
  using (true);

-- Anyone (anon or authenticated) can create a shared build snapshot
drop policy if exists "Anyone can create shared builds" on public.shared_builds;
create policy "Anyone can create shared builds"
  on public.shared_builds
  for insert
  to anon, authenticated
  with check (true);
