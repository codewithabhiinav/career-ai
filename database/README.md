# CareerAI database files

Run these in the **Supabase Dashboard → SQL Editor**, in this order. Open each file, copy its *contents*, paste into a new query and press Run (never paste the file name). Every script is safe to re-run, and they also **upgrade** a database created by an older version of this project.

| Order | File | What it does |
|---|---|---|
| 1 | `01_schema.sql` | Tables, constraints, indexes, and the new-user trigger (only `student` / `company` can self-register). |
| 2 | `02_rls.sql` | Row Level Security, helper functions, guard triggers, and the private `resumes` storage bucket + policies. |
| 3 | `03_seed.sql` | Skills, courses (with skill links), career paths and career-skill links. |
| 4 | `06_views.sql` | Reporting views used by the admin **Reports** page. |
| 5 | `05_admin_setup.sql` | After you register, edit the email and run it to make yourself admin. |

`04_viva_queries.sql` holds 26 demonstration queries (not a setup script).

## Authentication settings (Supabase → Authentication)
* **Providers → Email**: enabled. For quick local testing you may turn off *Confirm email*; otherwise users confirm via the emailed link.
* For **Email code** sign-in, edit the *Magic Link* email template to include `{{ .Token }}` (the numeric code). Password sign-in works without this.

## What the security rules guarantee
* Nobody can register as admin or edit their own `role` (restricted sign-up trigger + guard trigger).
* Students see only their own records; companies see a student's profile, skills, projects and resume **only after that student applied** to one of the company's opportunities.
* Students can apply only to *open* opportunities before the deadline and at/above the minimum CGPA (checked in SQL, not by the AI).
* Students can only withdraw an application; companies can only change its status; neither can change who/what it belongs to.
* Resume files are private; downloads use 60-second signed links.
