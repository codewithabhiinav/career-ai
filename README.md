# CareerAI — Career, Placement & Employment Management System (v2)

Next.js 16 + Supabase (PostgreSQL, Auth, Storage) capstone for students, companies and administrators, with an AI Career Toolkit running on an NVIDIA-hosted model.

```
CareerAI_Supabase_Capstone/
├── database/    SQL scripts (schema, RLS, seed, views, viva queries)
├── docs/        modules, viva notes, AI architecture, roadmap
└── frontend/    the Next.js app
```

## Quick start
1. Create a Supabase project.
2. Run the SQL scripts in order — see `database/README.md` (01 → 02 → 03 → 06, then 05 after you register).
3. In `frontend`: `copy .env.local.example .env.local` (Windows) or `cp .env.local.example .env.local`, then fill in the Supabase URL + anon key and your `NVIDIA_API_KEY`.
4. `npm install` then `npm run dev`, and open the URL it prints.
5. Register a student and a company account. To become admin, run `database/05_admin_setup.sql` with your email.

> After editing `.env.local`, **restart** `npm run dev` — Next.js reads it only at start-up.

## Features
* **Student:** profile with completeness meter, education / skills / projects / certifications, private resume upload, job + internship board with explainable skill-match %, eligibility checks, apply with cover note, application tracking and withdrawal, interviews, gap-aware course and career-path pages.
* **Company:** profile, jobs and internships with required skills / minimum CGPA / deadline, applicant review (candidate detail, resumes, match %), status changes, interview scheduling.
* **Admin:** overview, Reports (funnel, placement by college, skill demand, company summary, CSV export), CRUD for students, companies, jobs, internships, applications, interviews, skills, courses, career paths.
* **AI Career Toolkit** (7 skills): resume structuring and review, job fit, career guidance, mock interview, job shortlist, report explainer. "Insert my profile" fills the prompt from your own data. Results render as formatted Markdown with copy.

## AI model configuration
NVIDIA retires and adds hosted models often, so the app **chooses a working model automatically** (see `docs/NVIDIA_AI_ARCHITECTURE.md`). You only need `NVIDIA_API_KEY`. If you ever see "No NVIDIA model answered", copy a model ID from build.nvidia.com ("Get API Code") into `NVIDIA_MODEL`. The AI route also requires you to be signed in and is rate-limited.

## Limitations (honest list)
* AI input is pasted/loaded text; PDF/DOCX parsing is not included.
* There is no vector-search RAG pipeline; do not describe the app as RAG-enabled.
* AI output is advisory and never accepts or rejects candidates.
* Email-code sign-in needs the Supabase email template to include `{{ .Token }}`; password sign-in works out of the box.
* Do not put the Supabase **service-role** key in the browser or in any `NEXT_PUBLIC_` variable.

See `CHANGELOG.md` for everything fixed in this version.
