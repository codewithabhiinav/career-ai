-- CareerAI Row Level Security. Safe to re-run: every public policy is dropped and recreated.
-- Run AFTER 01_schema.sql.

-- ---------------------------------------------------------------- enable RLS
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.companies enable row level security;
alter table public.skills enable row level security;
alter table public.student_skills enable row level security;
alter table public.education enable row level security;
alter table public.projects enable row level security;
alter table public.certifications enable row level security;
alter table public.resumes enable row level security;
alter table public.jobs enable row level security;
alter table public.job_skills enable row level security;
alter table public.internships enable row level security;
alter table public.internship_skills enable row level security;
alter table public.applications enable row level security;
alter table public.interviews enable row level security;
alter table public.courses enable row level security;
alter table public.course_skills enable row level security;
alter table public.career_paths enable row level security;
alter table public.career_skills enable row level security;

-- ---------------------------------------------------------------- helper functions
-- SECURITY DEFINER lets policies look across tables without triggering recursive RLS checks.
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from profiles where id=auth.uid() and role='admin') $$;
create or replace function public.student_id() returns bigint language sql stable security definer set search_path=public as $$
  select id from students where profile_id=auth.uid() limit 1 $$;
create or replace function public.company_id() returns bigint language sql stable security definer set search_path=public as $$
  select id from companies where profile_id=auth.uid() limit 1 $$;

create or replace function public.company_owns_job(jid bigint) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from jobs where id=jid and company_id=public.company_id()) $$;
create or replace function public.company_owns_internship(iid bigint) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from internships where id=iid and company_id=public.company_id()) $$;

-- A company may see a student's data only once that student has applied to one of its opportunities.
create or replace function public.company_can_view_student(sid bigint) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from applications a
    left join jobs j on j.id=a.job_id
    left join internships i on i.id=a.internship_id
    where a.student_id=sid and (j.company_id=public.company_id() or i.company_id=public.company_id())) $$;
create or replace function public.company_can_view_profile(pid uuid) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from students s where s.profile_id=pid and public.company_can_view_student(s.id)) $$;

create or replace function public.student_applied_job(jid bigint) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from applications where job_id=jid and student_id=public.student_id()) $$;
create or replace function public.student_applied_internship(iid bigint) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from applications where internship_id=iid and student_id=public.student_id()) $$;

-- Deterministic eligibility (open + before deadline + CGPA threshold). Enforced in the database, not by the AI.
create or replace function public.can_apply_job(jid bigint) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from jobs j where j.id=jid and j.status='open' and (j.deadline is null or j.deadline>=current_date)
    and (j.minimum_cgpa is null or coalesce((select cgpa from students where id=public.student_id()),0)>=j.minimum_cgpa)) $$;
create or replace function public.can_apply_internship(iid bigint) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from internships j where j.id=iid and j.status='open' and (j.deadline is null or j.deadline>=current_date)
    and (j.minimum_cgpa is null or coalesce((select cgpa from students where id=public.student_id()),0)>=j.minimum_cgpa)) $$;

create or replace function public.company_owns_application(aid bigint, sid bigint) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from applications a where a.id=aid and a.student_id=sid
    and (public.company_owns_job(a.job_id) or public.company_owns_internship(a.internship_id))) $$;

-- ---------------------------------------------------------------- drop every existing public policy (re-runnable)
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname='public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- ---------------------------------------------------------------- profiles / students / companies
create policy profiles_select on profiles for select using(id=auth.uid() or public.is_admin() or public.company_can_view_profile(id));
create policy profiles_update on profiles for update using(id=auth.uid() or public.is_admin()) with check(id=auth.uid() or public.is_admin());
create policy profiles_admin_write on profiles for all using(public.is_admin()) with check(public.is_admin());

create policy students_self on students for all using(profile_id=auth.uid() or public.is_admin()) with check(profile_id=auth.uid() or public.is_admin());
create policy students_company_read on students for select using(public.company_can_view_student(id));

create policy companies_self on companies for all using(profile_id=auth.uid() or public.is_admin()) with check(profile_id=auth.uid() or public.is_admin());
create policy companies_read on companies for select to authenticated using(true);

-- ---------------------------------------------------------------- skills catalogue
create policy skills_read on skills for select using(true);
create policy skills_authenticated_insert on skills for insert to authenticated with check(auth.uid() is not null);
create policy skills_admin on skills for all using(public.is_admin()) with check(public.is_admin());

-- ---------------------------------------------------------------- student-owned records (companies may read applicants' data)
create policy student_skills_self on student_skills for all using(student_id=public.student_id() or public.is_admin()) with check(student_id=public.student_id() or public.is_admin());
create policy student_skills_company on student_skills for select using(public.company_can_view_student(student_id));
create policy education_self on education for all using(student_id=public.student_id() or public.is_admin()) with check(student_id=public.student_id() or public.is_admin());
create policy education_company on education for select using(public.company_can_view_student(student_id));
create policy projects_self on projects for all using(student_id=public.student_id() or public.is_admin()) with check(student_id=public.student_id() or public.is_admin());
create policy projects_company on projects for select using(public.company_can_view_student(student_id));
create policy certifications_self on certifications for all using(student_id=public.student_id() or public.is_admin()) with check(student_id=public.student_id() or public.is_admin());
create policy certifications_company on certifications for select using(public.company_can_view_student(student_id));
create policy resumes_self on resumes for all using(student_id=public.student_id() or public.is_admin()) with check(student_id=public.student_id() or public.is_admin());
create policy resumes_company on resumes for select using(public.company_can_view_student(student_id));

-- ---------------------------------------------------------------- jobs and internships
create policy jobs_select on jobs for select using(status='open' or company_id=public.company_id() or public.is_admin() or public.student_applied_job(id));
create policy jobs_insert on jobs for insert with check(company_id=public.company_id() or public.is_admin());
create policy jobs_update on jobs for update using(company_id=public.company_id() or public.is_admin()) with check(company_id=public.company_id() or public.is_admin());
create policy jobs_delete on jobs for delete using(company_id=public.company_id() or public.is_admin());

create policy internships_select on internships for select using(status='open' or company_id=public.company_id() or public.is_admin() or public.student_applied_internship(id));
create policy internships_insert on internships for insert with check(company_id=public.company_id() or public.is_admin());
create policy internships_update on internships for update using(company_id=public.company_id() or public.is_admin()) with check(company_id=public.company_id() or public.is_admin());
create policy internships_delete on internships for delete using(company_id=public.company_id() or public.is_admin());

create policy job_skills_read on job_skills for select using(true);
create policy job_skills_write on job_skills for all using(public.company_owns_job(job_id) or public.is_admin()) with check(public.company_owns_job(job_id) or public.is_admin());
create policy internship_skills_read on internship_skills for select using(true);
create policy internship_skills_write on internship_skills for all using(public.company_owns_internship(internship_id) or public.is_admin()) with check(public.company_owns_internship(internship_id) or public.is_admin());

-- ---------------------------------------------------------------- applications
create policy applications_select on applications for select using(
  student_id=public.student_id() or public.is_admin() or public.company_owns_job(job_id) or public.company_owns_internship(internship_id));
create policy applications_student_insert on applications for insert with check(
  student_id=public.student_id() and status='applied'
  and ((job_id is not null and public.can_apply_job(job_id)) or (internship_id is not null and public.can_apply_internship(internship_id))));
-- Students, owning companies and admins may update; the guard trigger below limits WHAT each may change.
create policy applications_update on applications for update
  using(student_id=public.student_id() or public.is_admin() or public.company_owns_job(job_id) or public.company_owns_internship(internship_id))
  with check(student_id=public.student_id() or public.is_admin() or public.company_owns_job(job_id) or public.company_owns_internship(internship_id));
create policy applications_admin_write on applications for all using(public.is_admin()) with check(public.is_admin());

create or replace function public.guard_application_update() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or public.is_admin() then return new; end if;  -- SQL editor / admins
  if new.student_id<>old.student_id or new.job_id is distinct from old.job_id
     or new.internship_id is distinct from old.internship_id or new.applied_at is distinct from old.applied_at then
    raise exception 'Application owner and target cannot be changed';
  end if;
  if old.student_id=public.student_id() then
    if new.status is distinct from old.status then
      if new.status<>'withdrawn' or old.status not in ('applied','shortlisted','interview') then
        raise exception 'Students can only withdraw an application that is still in progress';
      end if;
    end if;
    if new.cover_note is distinct from old.cover_note and old.status<>'applied' then
      raise exception 'The cover note can only be edited while the application is still "applied"';
    end if;
  else
    if new.cover_note is distinct from old.cover_note then raise exception 'Companies cannot edit a student cover note'; end if;
    if new.status='withdrawn' and old.status<>'withdrawn' then raise exception 'Only the student can withdraw an application'; end if;
    if old.status='withdrawn' then raise exception 'A withdrawn application cannot be changed'; end if;
  end if;
  return new;
end; $$;
drop trigger if exists trg_guard_application_update on public.applications;
create trigger trg_guard_application_update before update on public.applications for each row execute procedure public.guard_application_update();

-- ---------------------------------------------------------------- profiles: block role escalation
-- SECURITY FIX: profiles_update lets a user edit their own row, so role changes must be limited to admins / SQL editor.
create or replace function public.guard_profile_update() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or public.is_admin() then return new; end if;
  if new.role is distinct from old.role then raise exception 'Only an administrator can change a role'; end if;
  if new.id<>old.id then raise exception 'Profile id cannot be changed'; end if;
  return new;
end; $$;
drop trigger if exists trg_guard_profile_update on public.profiles;
create trigger trg_guard_profile_update before update on public.profiles for each row execute procedure public.guard_profile_update();

-- ---------------------------------------------------------------- interviews
-- Students may read their interviews; only the owning company (or an admin) schedules or edits them.
create policy interviews_select on interviews for select using(student_id=public.student_id() or company_id=public.company_id() or public.is_admin());
create policy interviews_company_write on interviews for all
  using(company_id=public.company_id() or public.is_admin())
  with check(public.is_admin() or (company_id=public.company_id() and public.company_owns_application(application_id,student_id)));

-- ---------------------------------------------------------------- learning catalogue
create policy courses_read on courses for select using(true);
create policy courses_admin on courses for all using(public.is_admin()) with check(public.is_admin());
create policy course_skills_read on course_skills for select using(true);
create policy course_skills_admin on course_skills for all using(public.is_admin()) with check(public.is_admin());
create policy careers_read on career_paths for select using(true);
create policy careers_admin on career_paths for all using(public.is_admin()) with check(public.is_admin());
create policy career_skills_read on career_skills for select using(true);
create policy career_skills_admin on career_skills for all using(public.is_admin()) with check(public.is_admin());

-- ---------------------------------------------------------------- storage: private "resumes" bucket
-- Files live under  <student_id>/<timestamp>-<name>.  The first folder is the owning student's id.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('resumes','resumes',false,5242880,array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists storage_resumes_admin on storage.objects;
drop policy if exists storage_resumes_student on storage.objects;
drop policy if exists storage_resumes_company on storage.objects;

create policy storage_resumes_admin on storage.objects for all
  using(bucket_id='resumes' and public.is_admin()) with check(bucket_id='resumes' and public.is_admin());
create policy storage_resumes_student on storage.objects for all
  using(bucket_id='resumes' and (storage.foldername(name))[1]=public.student_id()::text)
  with check(bucket_id='resumes' and (storage.foldername(name))[1]=public.student_id()::text);
create policy storage_resumes_company on storage.objects for select
  using(bucket_id='resumes' and case when (storage.foldername(name))[1] ~ '^[0-9]+$'
        then public.company_can_view_student(((storage.foldername(name))[1])::bigint) else false end);
