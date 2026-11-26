# Changelog — v2

## Bugs fixed
**Build / runtime**
* All 8 admin pages had invalid JSX (`columns=['id', …]` without braces) so `next build` failed — rewritten.
* `@/lib/supabase-browser` imports (courses, careers, internships, students, companies pages) had no `@/` alias — alias added and the pages rewritten properly.
* Those same pages queried columns that do not exist (`difficulty`, `duration_months`, `stipend`, `company_name`, `full_name` on students) and used CSS classes that were never defined — replaced.
* Student **Interviews** page queried a non-existent relation (`applications → companies`) and always errored.
* Company **Applicants** page used an invalid `.or('jobs.company_id…')` filter on embedded rows.
* Students could not see company names on jobs (companies had no read policy).
* Empty form fields were sent as `''` to integer/date/numeric columns, so Profile, Education and admin saves failed.
* `Job` type referenced columns that did not exist (`minimum_cgpa`, `application_deadline`); `minimum_cgpa` now exists and is used.
* Skills page: starter skills could overwrite each other (name-sum ids) and `ilike` did not escape `%`/`_`.
* A new Supabase client was created on every call — now a single shared client.
* Register page redirected away before showing the confirmation message; passwords registered at sign-up could not be used to log in (login was code-only) — password login added.
* Seed referenced a skill (`Web Accessibility`) that did not exist, so those career links were silently dropped; re-running the seed duplicated courses.
* Missing `.env.local.example` referred to in the README.

**AI route**
* "NVIDIA endpoint returned HTTP 404" and "model … reached its end of life": hard-coded model IDs. The route now discovers models available to your key, falls back automatically, and reports what was tried.
* The route was callable by anyone; it now requires a verified Supabase session and is rate-limited.

**Security (important)**
* Anyone could register as **admin** by sending `role: "admin"` in sign-up metadata — now only student/company are accepted.
* Any user could `UPDATE profiles SET role='admin'` on themselves — blocked by a guard trigger.
* Companies could re-assign any application to another student (`with check (true)`) — now guarded by a trigger.
* Any student could create/alter interviews — now only the owning company/admin can.
* Students could apply to closed, expired or CGPA-ineligible opportunities — enforced in RLS.
* Companies had no way to read applicant profiles/resumes — added least-privilege policies (only after an application exists), plus private storage with signed URLs.

## Enhancements
* Role-aware dashboards, active sidebar highlight, grouped navigation, loading / empty / error states, status pills.
* Job & internship board: search, filters, sorting, explainable skill match %, eligibility messages, cover note, withdraw.
* Company: required skills per opportunity, minimum CGPA, deadline, open/close toggle, applicant counts, candidate detail panel, interview scheduling and management.
* Admin: Reports page with SQL views + CSV export; interviews management; joined tables with search.
* Student: profile completeness, courses and career paths with skill-gap analysis.
* AI Toolkit: insert-my-profile, load text file, Markdown rendering, copy, model/diagnostic info.
* Registration with confirm-password, login with password or email code and resend cooldown.
* Database: idempotent scripts that also upgrade older databases, constraints and indexes, 5 reporting views, 6 more viva queries.
* Security headers, error / not-found pages, accessibility labels and focus styles.
