'use client'
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import RolePage from '../../../../components/RolePage'
import { Empty, Loading, Notice, PageHeader, StatusPill } from '../../../../components/ui'
import { getCompanyId } from '../../../../lib/auth'
import { errorText, fmtDate } from '../../../../lib/format'
import { matchSkills, type NeedSkill } from '../../../../lib/skillMatch'
import { supabase } from '../../../../lib/supabase'

const STATUSES = ['applied', 'shortlisted', 'interview', 'selected', 'rejected']
type Msg = { tone: 'info' | 'error' | 'success'; text: string } | null

function Detail({ a, companyId, onChange, setMsg }: { a: any; companyId: number; onChange: () => void; setMsg: (m: Msg) => void }) {
  const [d, setD] = useState<any>(null)
  const [iv, setIv] = useState({ scheduled_at: '', mode: 'Online', meeting_url: '', notes: '' })
  const [busy, setBusy] = useState(false)
  const sid = a.student_id
  useEffect(() => {
    (async () => {
      const db = supabase()
      const [sk, ed, pr, ce, rs] = await Promise.all([db.from('student_skills').select('proficiency,skills(name)').eq('student_id', sid), db.from('education').select('*').eq('student_id', sid), db.from('projects').select('*').eq('student_id', sid), db.from('certifications').select('*').eq('student_id', sid), db.from('resumes').select('*').eq('student_id', sid).order('created_at', { ascending: false })])
      setD({ sk: sk.data || [], ed: ed.data || [], pr: pr.data || [], ce: ce.data || [], rs: rs.data || [] })
    })().catch(e => setMsg({ tone: 'error', text: errorText(e) }))
  }, [sid, setMsg])

  async function open(path: string) {
    const { data, error } = await supabase().storage.from('resumes').createSignedUrl(path, 60)
    if (error || !data) setMsg({ tone: 'error', text: error?.message || 'Could not open the file.' }); else window.open(data.signedUrl, '_blank', 'noopener')
  }
  async function schedule() {
    if (!iv.scheduled_at) { setMsg({ tone: 'error', text: 'Choose a date and time for the interview.' }); return }
    setBusy(true)
    const { error } = await supabase().from('interviews').insert({ application_id: a.id, student_id: sid, company_id: companyId, scheduled_at: new Date(iv.scheduled_at).toISOString(), mode: iv.mode, meeting_url: iv.meeting_url.trim() || null, notes: iv.notes.trim() || null, status: 'scheduled' })
    if (!error && ['applied', 'shortlisted'].includes(a.status)) await supabase().from('applications').update({ status: 'interview' }).eq('id', a.id)
    setBusy(false)
    if (error) { setMsg({ tone: 'error', text: error.message }); return }
    setMsg({ tone: 'success', text: 'Interview scheduled. The student can see it on their Interviews page.' }); setIv({ scheduled_at: '', mode: 'Online', meeting_url: '', notes: '' }); onChange()
  }
  const s = a.students
  if (!d) return <Loading />
  return <div className="detail">
    <div className="two">
      <div><h4>Candidate</h4><p className="small">{[s?.degree, s?.branch].filter(Boolean).join(', ') || 'Degree not set'} · {s?.college || 'College not set'}{s?.graduation_year ? ` · ${s.graduation_year}` : ''}<br />CGPA: {s?.cgpa ?? '—'} · Phone: {s?.profiles?.phone || '—'}</p>
        {s?.bio && <p className="small">{s.bio}</p>}
        {a.cover_note && <><h4>Cover note</h4><p className="small quote">{a.cover_note}</p></>}
        <h4>Skills</h4><div className="chiprow">{d.sk.length ? d.sk.map((x: any, i: number) => <span className="chip" key={i}>{x.skills?.name} · {x.proficiency}/5</span>) : <span className="muted small">None listed</span>}</div>
        <h4>Resumes</h4>{d.rs.length ? d.rs.map((r: any) => <div key={r.id} className="small"><button className="linkbtn" onClick={() => open(r.storage_path)}>{r.file_name}</button> <span className="muted">({fmtDate(r.created_at)})</span></div>) : <span className="muted small">No resume uploaded</span>}</div>
      <div><h4>Education</h4>{d.ed.length ? <ul className="small">{d.ed.map((e: any) => <li key={e.id}>{e.institution}{e.degree ? `, ${e.degree}` : ''}{e.field_of_study ? ` (${e.field_of_study})` : ''} {e.start_year ?? ''}–{e.end_year ?? ''}</li>)}</ul> : <p className="muted small">None</p>}
        <h4>Projects</h4>{d.pr.length ? <ul className="small">{d.pr.map((p: any) => <li key={p.id}><b>{p.title}</b>{p.description ? ` — ${p.description}` : ''}{p.project_url && <> <a href={p.project_url} target="_blank" rel="noopener noreferrer">link</a></>}</li>)}</ul> : <p className="muted small">None</p>}
        <h4>Certifications</h4>{d.ce.length ? <ul className="small">{d.ce.map((c: any) => <li key={c.id}>{c.name}{c.issuer ? ` — ${c.issuer}` : ''}</li>)}</ul> : <p className="muted small">None</p>}</div>
    </div>
    <h4>Schedule interview</h4>
    <div className="formgrid compact">
      <div><label>Date &amp; time</label><input type="datetime-local" value={iv.scheduled_at} onChange={e => setIv({ ...iv, scheduled_at: e.target.value })} /></div>
      <div><label>Mode</label><select value={iv.mode} onChange={e => setIv({ ...iv, mode: e.target.value })}><option>Online</option><option>On-site</option><option>Phone</option></select></div>
      <div><label>Meeting link</label><input type="url" placeholder="https://…" value={iv.meeting_url} onChange={e => setIv({ ...iv, meeting_url: e.target.value })} /></div>
      <div><label>Note for the student</label><input value={iv.notes} onChange={e => setIv({ ...iv, notes: e.target.value })} /></div>
    </div>
    <button className="btn" disabled={busy} onClick={schedule}>{busy ? 'Scheduling…' : 'Schedule interview'}</button>
  </div>
}

function Applicants() {
  const [cid, setCid] = useState<number | null>(null)
  const [rows, setRows] = useState<any[]>([])
  const [skillMap, setSkillMap] = useState<{ have: Record<number, any[]>; need: Record<string, NeedSkill[]> }>({ have: {}, need: {} })
  const [status, setStatus] = useState(''); const [q, setQ] = useState(''); const [open, setOpen] = useState<number | null>(null)
  const [msg, setMsg] = useState<Msg>(null); const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const id = await getCompanyId(); if (!id) { setMsg({ tone: 'error', text: 'Company record not found.' }); return }
    setCid(id); const db = supabase()
    // RLS already limits applications to this company's opportunities, so no manual company filter is needed.
    const { data, error } = await db.from('applications').select('id,status,cover_note,applied_at,student_id,job_id,internship_id,students(id,college,degree,branch,graduation_year,cgpa,bio,profiles(full_name,email,phone)),jobs(id,title),internships(id,title)').order('applied_at', { ascending: false })
    if (error) { setMsg({ tone: 'error', text: error.message }); return }
    const apps = data || []; setRows(apps)
    const sids = [...new Set(apps.map((a: any) => a.student_id))], jids = [...new Set(apps.map((a: any) => a.job_id).filter(Boolean))], iids = [...new Set(apps.map((a: any) => a.internship_id).filter(Boolean))]
    const [ss, js, is] = await Promise.all([
      sids.length ? db.from('student_skills').select('student_id,skill_id,proficiency,skills(name)').in('student_id', sids) : { data: [] },
      jids.length ? db.from('job_skills').select('job_id,required_level,skills(id,name)').in('job_id', jids) : { data: [] },
      iids.length ? db.from('internship_skills').select('internship_id,required_level,skills(id,name)').in('internship_id', iids) : { data: [] }])
    const have: Record<number, any[]> = {}, need: Record<string, NeedSkill[]> = {}
    ;(ss.data || []).forEach((x: any) => { (have[x.student_id] ||= []).push({ id: x.skill_id, name: x.skills?.name, proficiency: x.proficiency }) })
    ;(js.data || []).forEach((x: any) => { if (x.skills) (need['j' + x.job_id] ||= []).push({ id: x.skills.id, name: x.skills.name, level: x.required_level || 1 }) })
    ;(is.data || []).forEach((x: any) => { if (x.skills) (need['i' + x.internship_id] ||= []).push({ id: x.skills.id, name: x.skills.name, level: x.required_level || 1 }) })
    setSkillMap({ have, need })
  }, [])
  useEffect(() => { load().catch(e => setMsg({ tone: 'error', text: errorText(e) })).finally(() => setLoading(false)) }, [load])

  async function changeStatus(id: number, next: string) {
    const { error } = await supabase().from('applications').update({ status: next }).eq('id', id)
    if (error) setMsg({ tone: 'error', text: error.message }); else { setMsg({ tone: 'success', text: `Status changed to ${next}.` }); await load() }
  }
  const shown = useMemo(() => rows.filter(a => (!status || a.status === status) && `${a.students?.profiles?.full_name} ${a.students?.profiles?.email} ${a.jobs?.title || a.internships?.title}`.toLowerCase().includes(q.toLowerCase())), [rows, status, q])

  return <>
    <PageHeader eyebrow="HIRING" title="Applicants" subtitle="Review candidates, update their stage and schedule interviews. Match % compares candidate skills with the required skills you listed — it is guidance, not a decision." />
    <div className="toolbar"><input className="search" placeholder="Search candidate or opportunity…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search" /><select value={status} onChange={e => setStatus(e.target.value)} aria-label="Status filter"><option value="">All statuses</option>{[...STATUSES, 'withdrawn'].map(s => <option key={s}>{s}</option>)}</select></div>
    {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    {loading ? <Loading /> : shown.length === 0 ? <Empty title="No applicants found">Applications to your open jobs and internships will appear here.</Empty> :
      <div className="tablewrap"><table className="table"><thead><tr><th>Candidate</th><th>Applied for</th><th>Match</th><th>CGPA</th><th>Applied</th><th>Status</th><th /></tr></thead>
        <tbody>{shown.map(a => {
          const need = skillMap.need[a.job_id ? 'j' + a.job_id : 'i' + a.internship_id] || []; const m = matchSkills(skillMap.have[a.student_id] || [], need)
          return <Fragment key={a.id}><tr>
            <td><b>{a.students?.profiles?.full_name ?? 'Student'}</b><div className="muted small">{a.students?.profiles?.email}</div></td>
            <td>{a.jobs?.title || a.internships?.title}<div className="muted small">{a.job_id ? 'Job' : 'Internship'}</div></td>
            <td>{m.percent == null ? '—' : <span title={m.missing.length ? `Missing: ${m.missing.map(x => x.name).join(', ')}` : 'All required skills present'}>{m.percent}%</span>}</td>
            <td>{a.students?.cgpa ?? '—'}</td><td>{fmtDate(a.applied_at)}</td>
            <td>{a.status === 'withdrawn' ? <StatusPill value="withdrawn" /> : <select value={a.status} onChange={e => changeStatus(a.id, e.target.value)} aria-label="Change status">{STATUSES.map(s => <option key={s}>{s}</option>)}</select>}</td>
            <td><button className="btn secondary" onClick={() => setOpen(open === a.id ? null : a.id)}>{open === a.id ? 'Hide' : 'Details'}</button></td></tr>
            {open === a.id && cid && <tr><td colSpan={7} style={{ whiteSpace: 'normal', background: '#f8f9fd' }}><Detail a={a} companyId={cid} onChange={load} setMsg={setMsg} /></td></tr>}</Fragment>
        })}</tbody></table></div>}
  </>
}
export default function Page() { return <RolePage roles={['company']}><Applicants /></RolePage> }
