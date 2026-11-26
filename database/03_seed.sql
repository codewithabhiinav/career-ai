-- Safe starter data: catalog/reference rows only. Re-runnable without creating fake auth users.
insert into public.skills(name,category) values
('Python','Programming'),('SQL','Database'),('Machine Learning','AI'),('React','Frontend'),('Next.js','Frontend'),('Git','Tools'),('Docker','DevOps'),('Java','Programming'),('Communication','Soft Skills'),('Data Analysis','Data'),('TypeScript','Programming'),('PostgreSQL','Database'),('REST APIs','Backend'),('Problem Solving','Soft Skills'),('Cloud Fundamentals','Cloud'),('Data Visualization','Data'),('Statistics','Data'),('Linux','Tools'),('Prompt Engineering','AI'),('Model Evaluation','AI'),('Web Accessibility','Frontend'),('JavaScript','Programming'),('Node.js','Backend'),('AWS','Cloud'),('Kubernetes','DevOps'),('Teamwork','Soft Skills') on conflict(name) do nothing;

insert into public.courses(title,provider,level,url,description) values
('SQL Fundamentals','CareerAI','Beginner','https://www.postgresql.org/docs/','Learn tables, joins, constraints and relational database fundamentals.'),
('React Fundamentals','CareerAI','Beginner','https://react.dev/','Build component-based user interfaces.'),
('Python for Data','CareerAI','Intermediate','https://docs.python.org/3/','Practice Python fundamentals for data analysis.'),
('TypeScript Essentials','CareerAI','Beginner','https://www.typescriptlang.org/docs/','Add type safety to JavaScript applications.'),
('Git and GitHub','CareerAI','Beginner','https://docs.github.com/en/get-started','Learn version control and collaborative development.'),
('PostgreSQL Query Guide','CareerAI','Intermediate','https://www.postgresql.org/docs/current/tutorial.html','Practice SQL queries and relational data design.'),
('Machine Learning Crash Course','Google','Intermediate','https://developers.google.com/machine-learning/crash-course','Learn foundational machine learning concepts.'),
('Web Accessibility','MDN','Beginner','https://developer.mozilla.org/en-US/docs/Web/Accessibility','Build more accessible web applications.'),
('Docker Getting Started','Docker','Beginner','https://docs.docker.com/get-started/','Understand containers and local development workflows.'),
('Statistics for Data Analysis','CareerAI','Beginner','https://www.khanacademy.org/math/statistics-probability','Review descriptive statistics and probability.')
on conflict do nothing;

-- Courses had no natural unique key, so older re-runs could create duplicates. Remove them, then keep them unique.
delete from public.courses c using public.courses d where c.title=d.title and c.provider is not distinct from d.provider and c.id>d.id;
create unique index if not exists courses_title_provider_unique on public.courses(title,coalesce(provider,''));

insert into public.career_paths(name,description) values
('AI Engineer','Build, evaluate and deploy AI-powered applications.'),
('Data Analyst','Turn data into useful insights with SQL, statistics and visualisation.'),
('Backend Developer','Design APIs, business logic and reliable data services.'),
('Frontend Developer','Build responsive, accessible user experiences.'),
('Full-Stack Developer','Build and connect user interfaces, APIs and databases.'),
('Data Engineer','Build dependable data pipelines and data platforms.'),
('Cloud / DevOps Engineer','Automate deployment, infrastructure and application operations.')
on conflict(name) do nothing;

-- Link career paths to relevant skills; these relationships make the demo data useful in joins.
insert into public.career_skills(career_path_id,skill_id,importance)
select cp.id,s.id,v.importance from (values
('AI Engineer','Python',5),('AI Engineer','Machine Learning',5),('AI Engineer','Statistics',4),('AI Engineer','Model Evaluation',4),('AI Engineer','SQL',3),
('Data Analyst','SQL',5),('Data Analyst','Data Analysis',5),('Data Analyst','Data Visualization',4),('Data Analyst','Statistics',4),('Data Analyst','Python',3),
('Backend Developer','REST APIs',5),('Backend Developer','PostgreSQL',5),('Backend Developer','Python',3),('Backend Developer','Git',4),
('Frontend Developer','React',5),('Frontend Developer','TypeScript',5),('Frontend Developer','Web Accessibility',3),('Frontend Developer','Git',4),
('Full-Stack Developer','React',4),('Full-Stack Developer','REST APIs',5),('Full-Stack Developer','PostgreSQL',4),('Full-Stack Developer','Git',4),
('Data Engineer','SQL',5),('Data Engineer','Python',5),('Data Engineer','Docker',3),('Data Engineer','Cloud Fundamentals',4),
('Cloud / DevOps Engineer','Linux',5),('Cloud / DevOps Engineer','Docker',5),('Cloud / DevOps Engineer','Cloud Fundamentals',5),('Cloud / DevOps Engineer','Git',4)
) as v(path_name,skill_name,importance)
join public.career_paths cp on cp.name=v.path_name join public.skills s on s.name=v.skill_name
on conflict(career_path_id,skill_id) do update set importance=excluded.importance;

-- Link courses to the skills they teach (powers "recommended courses" for skill gaps in the app).
insert into public.course_skills(course_id,skill_id)
select c.id,s.id from (values
('SQL Fundamentals','SQL'),('React Fundamentals','React'),('Python for Data','Python'),('Python for Data','Data Analysis'),
('TypeScript Essentials','TypeScript'),('Git and GitHub','Git'),('PostgreSQL Query Guide','PostgreSQL'),('PostgreSQL Query Guide','SQL'),
('Machine Learning Crash Course','Machine Learning'),('Web Accessibility','Web Accessibility'),('Docker Getting Started','Docker'),
('Statistics for Data Analysis','Statistics'),('Statistics for Data Analysis','Data Analysis')
) as v(course_title,skill_name)
join public.courses c on c.title=v.course_title join public.skills s on s.name=v.skill_name
on conflict do nothing;
