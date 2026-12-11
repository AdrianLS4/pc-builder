-- Add optional assembly service fee column to shared_builds
alter table public.shared_builds
  add column if not exists price_build_ensamble numeric(10, 2);
