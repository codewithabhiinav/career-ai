-- CareerAI schema. Safe to re-run: it creates what is missing and upgrades older installs in place.
-- Run in Supabase Dashboard -> SQL Editor (paste the file CONTENTS, not the file name).

create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('student','company','admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.application_status as enum ('applied','shortlisted','interview','selected','rejected','withdrawn');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- core tables
create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  role public.app_role not null default 'student',
  created_at timestamptz default now()
);

create table if not exists public.students(
  id bigint generated always as identity primary key,
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  college text, degree text, branch text, graduation_year int,
  cgpa numeric(4,2) check(cgpa between 0 and 10),
  bio text,
  created_at timestamptz default now()
);

create table if not exists public.companies(
  id bigint generated always as identity primary key,
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null, website text, industry text, location text, description text,
  created_at timestamptz default now()
);

create table if not exists public.skills(
  id bigint generated always as identity primary key,
  name text unique not null, category text,
  created_at timestamptz default now()
);

create table if not exists public.student_skills(
  student_id bigint references public.students(id) on delete cascade,
  skill_id bigint references public.skills(id) on delete cascade,
  proficiency int check(proficiency between 1 and 5),
  primary key(student_id,skill_id)
);

create table if not exists public.education(
  id bigint generated always as identity primary key,
  student_id bigint not null references public.students(id) on delete cascade,
  institution text not null, degree text, field_of_study text,
  start_year int, end_year int, grade text,
  created_at timestamptz default now()
);

create table if not exists public.projects(
  id bigint generated always as identity primary key,
  student_id bigint not null references public.students(id) on delete cascade,
  title text not null, description text, project_url text, start_date date, end_date date,
  created_at timestamptz default now()
);

create table if not exists public.certifications(
  id bigint generated always as identity primary key,
  student_id bigint not null references public.students(id) on delete cascade,
  name text not null, issuer text, issue_date date, credential_url text,
  created_at timestamptz default now()
);

create table if not exists public.resumes(
  id bigint generated always as identity primary key,
  student_id bigint not null references public.students(id) on delete cascade,
  file_name text not null, storage_path text not null,
  created_at timestamptz default now()
);

create table if not exists public.jobs(
  id bigint generated always as identity primary key,
  company_id bigint not null references public.companies(id) on delete cascade,
  title text not null, description text, location text, employment_type text,
  salary_min numeric, salary_max numeric, deadline date,
  status text not null default 'draft',
  created_at timestamptz default now()
);

create table if not exists public.job_skills(
  job_id bigint references public.jobs(id) on delete cascade,
  skill_id bigint references public.skills(id) on delete cascade,
  required_level int check(required_level between 1 and 5),
  primary key(job_id,skill_id)
);

create table if not exists public.internships(
  id bigint generated always as identity primary key,
  company_id bigint not null references public.companies(id) on delete cascade,
  title text not null, description text, location text, employment_type text,
  salary_min numeric, salary_max numeric, deadline date,
  status text not null default 'draft',
  created_at timestamptz default now()
);

create table if not exists public.internship_skills(
  internship_id bigint references public.internships(id) on delete cascade,
  skill_id bigint references public.skills(id) on delete cascade,
  required_level int check(required_level between 1 and 5),
  primary key(internship_id,skill_id)
);

create table if not exists public.applications(
  id bigint generated always as identity primary key,
  student_id bigint not null references public.students(id) on delete cascade,
  job_id bigint references public.jobs(id) on delete cascade,
  internship_id bigint references public.internships(id) on delete cascade,
  status public.application_status not null default 'applied',
  cover_note text,
  applied_at timestamptz default now(),
  check(((job_id is not null)::int+(internship_id is not null)::int)=1)
);
create unique index if not exists applications_job_unique on public.applications(student_id,job_id) where job_id is not null;
create unique index if not exists applications_internship_unique on public.applications(student_id,internship_id) where internship_id is not null;

create table if not exists public.interviews(
  id bigint generated always as identity primary key,
  application_id bigint not null references public.applications(id) on delete cascade,
  student_id bigint not null references public.students(id) on delete cascade,
  company_id bigint not null references public.companies(id) on delete cascade,
  scheduled_at timestamptz not null, mode text, meeting_url text,
  status text default 'scheduled', notes text,
  created_at timestamptz default now()
);

create table if not exists public.courses(
  id bigint generated always as identity primary key,
  title text not null, provider text, level text, url text, description text,
  created_at timestamptz default now()
);
create table if not exists public.course_skills(
  course_id bigint references public.courses(id) on delete cascade,
  skill_id bigint references public.skills(id) on delete cascade,
  primary key(course_id,skill_id)
);
create table if not exists public.career_paths(
  id bigint generated always as identity primary key,
  name text unique not null, description text,
  created_at timestamptz default now()
);
create table if not exists public.career_skills(
  career_path_id bigint references public.career_paths(id) on delete cascade,
  skill_id bigint references public.skills(id) on delete cascade,
  importance int default 1 check(importance between 1 and 5),
  primary key(career_path_id,skill_id)
);

-- ---------------------------------------------------------------- upgrades for databases created by older versions
alter table public.jobs        add column if not exists minimum_cgpa numeric(4,2) check(minimum_cgpa between 0 and 10);
alter table public.internships add column if not exists minimum_cgpa numeric(4,2) check(minimum_cgpa between 0 and 10);

do $$ begin
  if not exists(select 1 from pg_constraint where conname='jobs_status_check') then
    update public.jobs set status='draft' where status not in ('draft','open','closed');
    alter table public.jobs add constraint jobs_status_check check(status in ('draft','open','closed'));
  end if;
  if not exists(select 1 from pg_constraint where conname='internships_status_check') then
    update public.internships set status='draft' where status not in ('draft','open','closed');
    alter table public.internships add constraint internships_status_check check(status in ('draft','open','closed'));
  end if;
  if not exists(select 1 from pg_constraint where conname='interviews_status_check') then
    update public.interviews set status='scheduled' where status is null or status not in ('scheduled','completed','cancelled');
    alter table public.interviews add constraint interviews_status_check check(status in ('scheduled','completed','cancelled'));
  end if;
  if not exists(select 1 from pg_constraint where conname='jobs_salary_check') then
    alter table public.jobs add constraint jobs_salary_check check(salary_min is null or salary_max is null or salary_min<=salary_max) not valid;
  end if;
  if not exists(select 1 from pg_constraint where conname='internships_salary_check') then
    alter table public.internships add constraint internships_salary_check check(salary_min is null or salary_max is null or salary_min<=salary_max) not valid;
  end if;
end $$;

-- ---------------------------------------------------------------- indexes
create index if not exists idx_jobs_company on public.jobs(company_id);
create index if not exists idx_jobs_status on public.jobs(status);
create index if not exists idx_internships_company on public.internships(company_id);
create index if not exists idx_apps_student on public.applications(student_id);
create index if not exists idx_apps_job on public.applications(job_id);
create index if not exists idx_apps_internship on public.applications(internship_id);
create index if not exists idx_apps_status on public.applications(status);
create index if not exists idx_student_skills_skill on public.student_skills(skill_id);
create index if not exists idx_interviews_student on public.interviews(student_id);
create index if not exists idx_interviews_company on public.interviews(company_id);
create index if not exists idx_education_student on public.education(student_id);
create index if not exists idx_projects_student on public.projects(student_id);
create index if not exists idx_certs_student on public.certifications(student_id);
create index if not exists idx_resumes_student on public.resumes(student_id);

-- ---------------------------------------------------------------- new-user trigger
-- SECURITY FIX: the role comes from user-editable sign-up metadata, so only 'student' and 'company'
-- are accepted there. Admins are created only through 05_admin_setup.sql (a SQL Editor action).
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare r public.app_role;
begin
  r := case when new.raw_user_meta_data->>'role' = 'company' then 'company'::public.app_role else 'student'::public.app_role end;
  insert into public.profiles(id,full_name,email,phone,role)
    values(new.id,coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''),'User'),new.email,new.raw_user_meta_data->>'phone',r)
    on conflict(id) do nothing;
  if r='student' then
    insert into public.students(profile_id,college) values(new.id,new.raw_user_meta_data->>'college') on conflict(profile_id) do nothing;
  else
    insert into public.companies(profile_id,name,website,description)
      values(new.id,coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''),'Company'),new.raw_user_meta_data->>'website',new.raw_user_meta_data->>'description')
      on conflict(profile_id) do nothing;
  end if;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
