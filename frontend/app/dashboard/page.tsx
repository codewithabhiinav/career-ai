'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import RolePage from '../../components/RolePage'
import { Empty, Loading, Meter, Notice, PageHeader, Stat, StatusPill } from '../../components/ui'
import { getCompanyId, getStudentId } from '../../lib/auth'
import { errorText, fmtDate, fmtDateTime } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { Profile } from '../../lib/types'

const count = async (table: string, f?: (q: any) => any) => {
  let q = supabase().from(table).select('*', { count: 'exact', head: true }); if (f) q = f(q)
  const { count: n } = await q; return n ?? 0
}

function StudentHome({ p }: { p: Profile }) {
  const [d, setD] = useState<any>(null); const [err, setErr] = useState('')
  useEffect(() => {
    (async () => {
      const sid = await getStudentId(); if (!sid) { setErr('Student record not found.'); return }
      const db = supabase(); const now = new Date().toISOString()
      const [st, apps, ivs, skills, projects, resumes, edu, recent, next] = await Promise.all([
        db.from('students').select('college,degree,branch,graduation_year,cgpa,bio').eq('id', sid).maybeSingle(),
        count('applications', q => q.eq('student_id', sid)), count('interviews', q => q.eq('student_id', sid).eq('status', 'scheduled').gte('scheduled_at', now)),
        count('student_skills', q => q.eq('student_id', sid)), count('projects', q => q.eq('student_id', sid)), count('resumes', q => q.eq('student_id', sid)), count('education', q => q.eq('student_id', sid)),
        db.from('applications').select('id,status,applied_at,jobs(title,companies(name)),internships(title,companies(name))').eq('student_id', sid).order('applied_at', { ascending: false }).limit(4),
        db.from('interviews').select('id,scheduled_at,mode,companies(name)').eq('student_id', sid).eq('status', 'scheduled').gte('scheduled_at', now).order('scheduled_at').limit(3)])
      const s: any = st.data || {}
      const done = [s.college, s.degree, s.branch, s.graduation_year, s.cgpa, s.bio].filter(v => v != null && String(v).trim() !== '').length + (edu > 0 ? 1 : 0) + (skills >= 3 ? 1 : 0) + (projects > 0 ? 1 : 0) + (resumes > 0 ? 1 : 0)
      setD({ apps, ivs, skills, projects, resumes, edu, pct: Math.round(100 * done / 10), recent: recent.data || [], next: next.data || [] })
    })().catch(e => setErr(errorText(e)))
  }, [])
  if (err) return <Notice tone="error">{err}</Notice>
  if (!d) return <Loading />
  const todo = [d.pct < 100 && ['Complete your profile', '/dashboard/profile'], d.skills < 3 && ['Add at least 3 skills', '/dashboard/skills'], !d.resumes && ['Upload a resume', '/dashboard/resumes'], !d.projects && ['Add a project', '/dashboard/projects'], !d.apps && ['Apply to your first opportunity', '/dashboard/jobs']].filter(Boolean) as string[][]
  return <>
    <PageHeader eyebrow="STUDENT" title={`Welcome back, ${p.full_name.split(' ')[0]}`} subtitle="Here is where your job search stands." />
    <div className="grid"><Stat label="Applications" value={d.apps} href="/dashboard/applications" /><Stat label="Upcoming interviews" value={d.ivs} href="/dashboard/interviews" /><Stat label="Skills" value={d.skills} href="/dashboard/skills" /><Stat label="Resumes" value={d.resumes} href="/dashboard/resumes" /></div>
    <div className="two" style={{ marginTop: 18 }}>
      <section className="card"><h3>Profile completeness</h3><Meter value={d.pct} />{todo.length === 0 ? <p className="muted">Your profile is complete.</p> : <ul className="todo">{todo.map(([t, h]) => <li key={t}><Link href={h}>{t} →</Link></li>)}</ul>}</section>
      <section className="card"><h3>Upcoming interviews</h3>{d.next.length === 0 ? <p className="muted">None scheduled.</p> : <ul className="todo">{d.next.map((i: any) => <li key={i.id}><b>{i.companies?.name}</b> · {fmtDateTime(i.scheduled_at)} · {i.mode || 'TBD'}</li>)}</ul>}</section>
    </div>
    <div className="sectionhead"><h2>Recent applications</h2><Link className="btn secondary" href="/dashboard/applications">See all</Link></div>
    {d.recent.length === 0 ? <Empty title="No applications yet">Find something that fits in <Link href="/dashboard/jobs"><u>open jobs</u></Link> or <Link href="/dashboard/internships"><u>internships</u></Link>.</Empty> :
      <div className="tablewrap"><table className="table"><tbody>{d.recent.map((a: any) => { const o = a.jobs || a.internships; return <tr key={a.id}><td><b>{o?.title}</b></td><td>{o?.companies?.name}</td><td><StatusPill value={a.status} /></td><td>{fmtDate(a.applied_at)}</td></tr> })}</tbody></table></div>}
  </>
}

function CompanyHome({ p }: { p: Profile }) {
  const [d, setD] = useState<any>(null); const [err, setErr] = useState('')
  useEffect(() => {
    (async () => {
      const cid = await getCompanyId(); if (!cid) { setErr('Company record not found.'); return }
      const db = supabase(); const now = new Date().toISOString()
      const [jobs, ints, newApps, allApps, ivs, recent] = await Promise.all([
        count('jobs', q => q.eq('company_id', cid).eq('status', 'open')), count('internships', q => q.eq('company_id', cid).eq('status', 'open')),
        count('applications', q => q.eq('status', 'applied')), count('applications'), count('interviews', q => q.eq('company_id', cid).eq('status', 'scheduled').gte('scheduled_at', now)),
        db.from('applications').select('id,status,applied_at,students(profiles(full_name)),jobs(title),internships(title)').order('applied_at', { ascending: false }).limit(5)])
      setD({ jobs, ints, newApps, allApps, ivs, recent: recent.data || [] })
    })().catch(e => setErr(errorText(e)))
  }, [])
  if (err) return <Notice tone="error">{err}</Notice>
  if (!d) return <Loading />
  return <>
    <PageHeader eyebrow="COMPANY" title={`Hello, ${p.full_name}`} subtitle="Your hiring pipeline at a glance." />
    <div className="grid"><Stat label="Open jobs" value={d.jobs} href="/dashboard/company/jobs" /><Stat label="Open internships" value={d.ints} href="/dashboard/company/internships" /><Stat label="New applicants" value={d.newApps} hint="waiting for review" href="/dashboard/company/applicants" /><Stat label="All applicants" value={d.allApps} href="/dashboard/company/applicants" /><Stat label="Upcoming interviews" value={d.ivs} href="/dashboard/company/interviews" /></div>
    <div className="sectionhead"><h2>Latest applicants</h2><Link className="btn secondary" href="/dashboard/company/applicants">Review all</Link></div>
    {d.recent.length === 0 ? <Empty title="No applicants yet">Publish a job or internship and set its status to open.</Empty> :
      <div className="tablewrap"><table className="table"><tbody>{d.recent.map((a: any) => <tr key={a.id}><td><b>{a.students?.profiles?.full_name ?? 'Student'}</b></td><td>{a.jobs?.title || a.internships?.title}</td><td><StatusPill value={a.status} /></td><td>{fmtDate(a.applied_at)}</td></tr>)}</tbody></table></div>}
  </>
}

function AdminHome() {
  const [d, setD] = useState<any>(null); const [err, setErr] = useState('')
  useEffect(() => {
    (async () => {
      const [students, companies, jobs, ints, apps, selected, ivs, skills] = await Promise.all([count('students'), count('companies'), count('jobs'), count('internships'), count('applications'), count('applications', q => q.eq('status', 'selected')), count('interviews'), count('skills')])
      setD({ students, companies, jobs, ints, apps, selected, ivs, skills })
    })().catch(e => setErr(errorText(e)))
  }, [])
  if (err) return <Notice tone="error">{err}</Notice>
  if (!d) return <Loading />
  return <>
    <PageHeader eyebrow="ADMINISTRATOR" title="Platform overview" subtitle="Live totals from PostgreSQL. Open Reports for breakdowns and CSV export." actions={<Link className="btn" href="/dashboard/admin/reports">Open reports</Link>} />
    <div className="grid"><Stat label="Students" value={d.students} href="/dashboard/admin/students" /><Stat label="Companies" value={d.companies} href="/dashboard/admin/companies" /><Stat label="Jobs" value={d.jobs} href="/dashboard/admin/jobs" /><Stat label="Internships" value={d.ints} href="/dashboard/admin/internships" /><Stat label="Applications" value={d.apps} href="/dashboard/admin/applications" /><Stat label="Selected" value={d.selected} hint="applications marked selected" /><Stat label="Interviews" value={d.ivs} href="/dashboard/admin/interviews" /><Stat label="Skills in catalogue" value={d.skills} href="/dashboard/admin/skills" /></div>
  </>
}

export default function Dashboard() {
  return <RolePage>{p => <>{p.role === 'student' ? <StudentHome p={p} /> : p.role === 'company' ? <CompanyHome p={p} /> : <AdminHome />}</>}</RolePage>
}
