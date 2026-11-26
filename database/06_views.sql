-- Reporting views used by the admin Reports page and the viva. Safe to re-run. Run after 01 and 02.
-- security_invoker makes each view obey the caller's RLS, so only admins see global totals.

create or replace view public.v_application_funnel with (security_invoker=true) as
select status::text as status, count(*)::int as total from public.applications group by status;

create or replace view public.v_skill_demand with (security_invoker=true) as
select s.name as skill, s.category,
  (select count(*) from public.student_skills ss where ss.skill_id=s.id)::int as students_with_skill,
  ((select count(*) from public.job_skills js where js.skill_id=s.id)
   +(select count(*) from public.internship_skills isk where isk.skill_id=s.id))::int as opportunities_requiring_skill
from public.skills s;

create or replace view public.v_company_summary with (security_invoker=true) as
select c.id as company_id, c.name,
  count(distinct j.id)::int as jobs,
  count(distinct i.id)::int as internships,
  count(distinct a.id)::int as applications,
  count(distinct a.id) filter (where a.status='selected')::int as selected
from public.companies c
left join public.jobs j on j.company_id=c.id
left join public.internships i on i.company_id=c.id
left join public.applications a on a.job_id=j.id or a.internship_id=i.id
group by c.id,c.name;

create or replace view public.v_student_summary with (security_invoker=true) as
select s.id as student_id, p.full_name, p.email, s.college, s.branch, s.graduation_year, s.cgpa,
  (select count(*) from public.student_skills ss where ss.student_id=s.id)::int as skills,
  (select count(*) from public.applications a where a.student_id=s.id)::int as applications,
  exists(select 1 from public.applications a where a.student_id=s.id and a.status='selected') as placed
from public.students s join public.profiles p on p.id=s.profile_id;

create or replace view public.v_placement_by_college with (security_invoker=true) as
select coalesce(nullif(college,''),'Unspecified') as college,
  count(*)::int as students,
  count(*) filter (where placed)::int as placed,
  round(100.0*count(*) filter (where placed)/nullif(count(*),0),1) as placement_percent,
  round(avg(cgpa),2) as average_cgpa
from public.v_student_summary group by 1;
