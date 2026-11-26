-- 1 All students
select * from students;
-- 2 Students with CGPA >= 8
select * from students where cgpa>=8 order by cgpa desc;
-- 3 Student skills
select s.id,s.college,sk.name,ss.proficiency from students s join student_skills ss on ss.student_id=s.id join skills sk on sk.id=ss.skill_id;
-- 4 Jobs with company
select j.title,c.name,j.location,j.status from jobs j join companies c on c.id=j.company_id;
-- 5 Open jobs
select * from jobs where status='open';
-- 6 Application history
select a.id,p.full_name,j.title,a.status,a.applied_at from applications a join students s on s.id=a.student_id join profiles p on p.id=s.profile_id left join jobs j on j.id=a.job_id;
-- 7 Applications by status
select status,count(*) from applications group by status order by count(*) desc;
-- 8 Company job count
select c.name,count(j.id) as jobs from companies c left join jobs j on j.company_id=c.id group by c.id,c.name;
-- 9 Required skills for jobs
select j.title,sk.name,js.required_level from jobs j join job_skills js on js.job_id=j.id join skills sk on sk.id=js.skill_id;
-- 10 Student count by college
select college,count(*) from students group by college order by count(*) desc;
-- 11 Interview report
select i.scheduled_at,i.mode,i.status,p.full_name,c.name from interviews i join students s on s.id=i.student_id join profiles p on p.id=s.profile_id join companies c on c.id=i.company_id;
-- 12 Students by application count
select p.full_name,count(a.id) as applications from students s join profiles p on p.id=s.profile_id left join applications a on a.student_id=s.id group by p.full_name order by applications desc;
-- 13 Jobs with no applications
select j.id,j.title from jobs j left join applications a on a.job_id=j.id where a.id is null;
-- 14 Eligibility example
select p.full_name,s.cgpa from students s join profiles p on p.id=s.profile_id where s.cgpa>=7.5;
-- 15 Skill frequency
select sk.name,count(ss.student_id) from skills sk left join student_skills ss on ss.skill_id=sk.id group by sk.name order by count(ss.student_id) desc;
-- 16 Open internships
select i.title,c.name,i.location from internships i join companies c on c.id=i.company_id where i.status='open';
-- 17 Selected candidates
select p.full_name,j.title from applications a join students s on s.id=a.student_id join profiles p on p.id=s.profile_id join jobs j on j.id=a.job_id where a.status='selected';
-- 18 Average CGPA
select avg(cgpa) from students;
-- 19 Applications per company
select c.name,count(a.id) from companies c left join jobs j on j.company_id=c.id left join applications a on a.job_id=j.id group by c.name;
-- 20 Top skills among students
select sk.name,avg(ss.proficiency) avg_proficiency,count(*) users from student_skills ss join skills sk on sk.id=ss.skill_id group by sk.name order by users desc;
-- 21 Application funnel (reporting view)
select * from v_application_funnel order by total desc;
-- 22 Placement by college (reporting view)
select * from v_placement_by_college order by placement_percent desc nulls last;
-- 23 Skill demand vs supply (reporting view)
select * from v_skill_demand order by opportunities_requiring_skill desc, students_with_skill desc;
-- 24 Company hiring summary (reporting view)
select * from v_company_summary order by applications desc;
-- 25 Students meeting a job's CGPA requirement (deterministic eligibility, not AI)
select j.title, p.full_name, s.cgpa from jobs j join students s on s.cgpa>=coalesce(j.minimum_cgpa,0) join profiles p on p.id=s.profile_id where j.status='open' order by j.title, s.cgpa desc;
-- 26 Skill gap for a career path (replace the name)
select sk.name, cs.importance from career_paths cp join career_skills cs on cs.career_path_id=cp.id join skills sk on sk.id=cs.skill_id where cp.name='Data Analyst' order by cs.importance desc;
