-- ============================================================================
-- STORAGE BUCKET FOR COMPONENT IMAGES (SUPABASE STORAGE)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('hardware-images', 'hardware-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view hardware images" on storage.objects;
create policy "Public can view hardware images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'hardware-images');

drop policy if exists "Admins can upload hardware images" on storage.objects;
create policy "Admins can upload hardware images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'hardware-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Admins can update hardware images" on storage.objects;
create policy "Admins can update hardware images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'hardware-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Admins can delete hardware images" on storage.objects;
create policy "Admins can delete hardware images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'hardware-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );
