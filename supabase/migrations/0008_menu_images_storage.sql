-- SnapTech Digital — Hospitality & Business Management SaaS
-- Migration 0008: Public Menu Images Storage Bucket + Tenant-Scoped RLS

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'menu-images',
  'menu-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read so no-login QR customer menus can render dish photos
drop policy if exists "menu_images_public_read" on storage.objects;
create policy "menu_images_public_read"
  on storage.objects
  for select
  using (bucket_id = 'menu-images');

-- Tenant members can upload only into their own organization_id folder prefix
drop policy if exists "menu_images_org_insert" on storage.objects;
create policy "menu_images_org_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'menu-images'
    and exists (
      select 1
      from public.organization_members m
      where m.user_id = auth.uid()
        and m.is_active = true
        and m.organization_id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists "menu_images_org_update" on storage.objects;
create policy "menu_images_org_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'menu-images'
    and exists (
      select 1
      from public.organization_members m
      where m.user_id = auth.uid()
        and m.is_active = true
        and m.organization_id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists "menu_images_org_delete" on storage.objects;
create policy "menu_images_org_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'menu-images'
    and exists (
      select 1
      from public.organization_members m
      where m.user_id = auth.uid()
        and m.is_active = true
        and m.organization_id::text = (storage.foldername(name))[1]
    )
  );
