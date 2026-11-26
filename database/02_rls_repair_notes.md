# Fixing `02_rls.sql` when policies already exist

The earlier script failed with PostgreSQL error `42710` because `CREATE POLICY profiles_self` was executed while that policy already existed. The updated `02_rls.sql` drops each policy by name before recreating it, so it can be run again.

## Run it
1. Open Supabase Dashboard → SQL Editor.
2. Open a new query and paste the complete contents of `02_rls.sql` from this folder.
3. Run the whole script and check for a green success result.

The script changes RLS policies, so review it before applying to production. It does not delete application records.

## User-added skills
The Skills page now lets signed-in students add any skill name. New skills are inserted into the shared `public.skills` catalog, then students can select proficiency from 1–5 and save their own skill profile. `02_rls.sql` adds an authenticated insert policy for the shared catalog. Keep the existing `skills_read` policy so the catalog can be read.
