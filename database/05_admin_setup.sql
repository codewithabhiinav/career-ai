-- Make an account an administrator. Replace the email with the account you registered from /register.
-- Run in Supabase SQL Editor. (Admins cannot be created from the website on purpose.)
update public.profiles set role='admin' where email='YOUR_ADMIN_EMAIL@example.com';
-- Verify (role should now read: admin):
select id,email,role from public.profiles where email='YOUR_ADMIN_EMAIL@example.com';
