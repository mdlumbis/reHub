-- reHUB: file storage. Run AFTER 0007 (Supabase only; uses the storage schema).
--   avatars  (public)  : provider profile photos   -> avatars/<user id>/photo-<ts>.jpg
--   prc-ids  (private) : photos of PRC ID cards     -> prc-ids/<user id>/prc-<ts>.jpg
-- Each user can only write inside their own folder. PRC IDs are readable only by the owner
-- (admins use the dashboard / service role).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true,  3145728, array['image/jpeg', 'image/png', 'image/webp']),
  ('prc-ids', 'prc-ids', false, 3145728, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "Avatar owners upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Avatar owners update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Avatar owners delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Anyone reads avatars" on storage.objects for select
  using (bucket_id = 'avatars');

create policy "PRC ID owners upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'prc-ids' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "PRC ID owners update" on storage.objects for update to authenticated
  using (bucket_id = 'prc-ids' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "PRC ID owners delete" on storage.objects for delete to authenticated
  using (bucket_id = 'prc-ids' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "PRC ID owners read" on storage.objects for select to authenticated
  using (bucket_id = 'prc-ids' and (storage.foldername(name))[1] = auth.uid()::text);
