# Viva talking points
- **Why PostgreSQL?** Many relationships: student–skills, job–skills, applications, interviews. Constraints keep the data consistent.
- **Why Supabase?** PostgreSQL + Auth + Storage behind a web API; Row Level Security enforces access inside the database.
- **Keys:** primary keys identify rows; foreign keys keep relationships valid; junction tables (`student_skills`, `job_skills`, `course_skills`, `career_skills`) model many-to-many.
- **Duplicate prevention:** partial unique indexes stop a student applying twice to the same opportunity.
- **RLS and least privilege:** students see their own data; a company sees a student's data only after that student applied to it (`company_can_view_student`).
- **Security fixes worth mentioning:** admin cannot be chosen at sign-up; a role cannot be self-edited (trigger); applications cannot be re-pointed to another student; eligibility (open, deadline, CGPA) is enforced in SQL.
- **Views:** `v_application_funnel`, `v_placement_by_college`, `v_skill_demand`, `v_company_summary` feed the Reports page (`04_viva_queries.sql` #21–24).
- **AI boundaries:** AI only advises (resume feedback, interview practice, fit explanation). Counts, eligibility and decisions are SQL / application logic; AI never accepts or rejects candidates.
