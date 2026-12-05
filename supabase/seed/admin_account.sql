-- reHUB admin test account. Run AFTER 0009 and test_accounts.sql (uses the same helper idea).
-- Login: admin@rehub.test (password given to the team separately; only the bcrypt hash is here).
-- To make a real account an admin instead:
--   update profiles set is_admin = true where email = 'you@example.com';
do $admin$
declare v_id uuid := gen_random_uuid();
begin
  if exists (select 1 from auth.users where email = 'admin@rehub.test') then
    update profiles set is_admin = true where email = 'admin@rehub.test';
    return;
  end if;
  insert into auth.users (id, instance_id, email, aud, role, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, recovery_token, email_change_token_new, email_change)
  values (v_id, '00000000-0000-0000-0000-000000000000', 'admin@rehub.test', 'authenticated', 'authenticated',
          '$2a$10$U1PAyEdCbUcsBcu/0l5Y7.A8c4qClPr4nE9zBPmhMFNMiWPtvdgUu', now(),
          '{"provider":"email","providers":["email"]}',
          '{"role":"patient","first_name":"reHUB","last_name":"Admin","full_name":"reHUB Admin"}',
          now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text, 'email',
          jsonb_build_object('sub', v_id::text, 'email', 'admin@rehub.test', 'email_verified', true), now(), now(), now());
  update profiles set is_admin = true where id = v_id;
end
$admin$;
