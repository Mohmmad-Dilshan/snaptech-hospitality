-- SnapTech Digital — First Master Admin Bootstrap (One-Time Manual Step)
-- ----------------------------------------------------------------------
-- 1. First create your account normally at /register (and verify email if enabled).
-- 2. Replace the placeholder email below and run this query ONCE in
--    Supabase Dashboard -> SQL Editor.
-- 3. Sign in at /login — you will be auto-redirected to /admin.
-- 4. 2FA starts OFF (optional). Turn it ON anytime at /admin/security.
-- 5. Add more admins from the UI at /admin/security -> Manage Master Admins.

insert into public.user_profiles (id, email, full_name, is_platform_admin)
select id, email, coalesce(raw_user_meta_data->>'full_name', email), true
from auth.users
where email = 'REPLACE_WITH_YOUR_EMAIL@example.com'
on conflict (id) do update
set is_platform_admin = true;
