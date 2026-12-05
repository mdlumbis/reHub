-- reHUB: admins can view PRC ID photos (for verification). Run AFTER 0009 (Supabase only).
create policy "Admins read PRC IDs" on storage.objects for select to authenticated
  using (bucket_id = 'prc-ids' and public.is_admin());
