'use client'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { currentUser } from '../lib/auth'
import { errorText, fmtDate, fmtMoney, isPast } from '../lib/format'
import { matchSkills, type HaveSkill, type NeedSkill } from '../lib/skillMatch'
import { supabase } from '../lib/supabase'
import type { OpportunityKind } from '../lib/types'
import { Empty, Loading, Meter, Notice, PageHeader, StatusPill } from './ui'

const FK: Record<OpportunityKind, { link: string; col: string }> = {
  jobs: { link: 'job_skills', col: 'job_id' },
  internships: { link: 'internship_skills', col: 'internship_id' },
}

/** Student-facing board for open jobs or internships, with skill match, eligibility checks and one-click apply. */
export default function OpportunityBoard({ kind }: { kind: OpportunityKind }) {
  const fk = FK[kind]
  const label = kind === 'jobs' ? 'job' : 'internship'
  const [rows, setRows] = useState<any[]>([])
  const [have, setHave] = useState<HaveSkill[]>([])
  const [cgpa, setCgpa] = useState<number | null>(null)
  const [studentId, setStudentId] = useState<number | null>(null)
  const [applied, setApplied] = useState<Record<number, string>>({})
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [onlyEligible, setOnlyEligible] = useState(false)
  const [sort, setSort] = useState<'match' | 'new' | 'deadline'>('match')
  const [openId, setOpenId] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const user = await currentUser(); if (!user) return
    const db = supabase()
    const { data: me } = await db.from('students').select('id,cgpa').eq('profile_id', user.id).maybeSingle()
    if (!me) { setMsg({ tone: 'error', text: 'Student profile not found for this account.' }); setLoading(false); return }
    setStudentId(me.id); setCgpa(me.cgpa == null ? null : Number(me.cgpa))
    const [opps, mine, apps] = await Promise.all([
      db.from(kind).select(`*,companies(name,location,industry),${fk.link}(required_level,skills(id,name))`).eq('status', 'open').order('created_at', { ascending: false }),
      db.from('student_skills').select('skill_id,proficiency,skills(name)').eq('student_id', me.id),
      db.from('applications').select(`id,status,${fk.col}`).eq('student_id', me.id).not(fk.col, 'is', null),
    ])
    const err = opps.error || mine.error || apps.error
    if (err) setMsg({ tone: 'error', text: err.message })
    setRows(opps.data || [])
    setHave((mine.data || []).map((r: any) => ({ id: r.skill_id, name: r.skills?.name ?? '', proficiency: Number(r.proficiency) || 1 })))
    const map: Record<number, string> = {}
    ;(apps.data || []).forEach((a: any) => { map[a[fk.col]] = a.status })
    setApplied(map); setLoading(false)
  }, [kind, fk.link, fk.col])

  useEffect(() => { load().catch(e => { setMsg({ tone: 'error', text: errorText(e) }); setLoading(false) }) }, [load])

  const enriched = useMemo(() => rows.map(r => {
    const need: NeedSkill[] = (r[fk.link] || []).filter((x: any) => x.skills).map((x: any) => ({ id: x.skills.id, name: x.skills.name, level: x.required_level || 1 }))
    const match = matchSkills(have, need)
    let blocked = ''
    if (r.deadline && isPast(r.deadline)) blocked = 'The application deadline has passed.'
    else if (r.minimum_cgpa != null && (cgpa == null || cgpa < Number(r.minimum_cgpa))) blocked = cgpa == null ? `Add your CGPA to your profile (minimum ${r.minimum_cgpa} required).` : `Minimum CGPA ${r.minimum_cgpa} required (yours: ${cgpa}).`
    return { ...r, match, blocked }
  }), [rows, have, cgpa, fk.link])

  const types = useMemo(() => [...new Set(rows.map(r => r.employment_type).filter(Boolean))] as string[], [rows])
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = enriched.filter(r => (!needle || `${r.title} ${r.location} ${r.companies?.name} ${r.description}`.toLowerCase().includes(needle)) && (!type || r.employment_type === type) && (!onlyEligible || !r.blocked))
    return list.sort((a, b) => sort === 'match' ? (b.match.percent ?? -1) - (a.match.percent ?? -1)
      : sort === 'deadline' ? String(a.deadline || '9999').localeCompare(String(b.deadline || '9999'))
      : String(b.created_at).localeCompare(String(a.created_at)))
  }, [enriched, q, type, onlyEligible, sort])

  async function apply(r: any) {
    if (!studentId) return
    setBusy(true); setMsg(null)
    const { error } = await supabase().from('applications').insert({ student_id: studentId, [fk.col]: r.id, status: 'applied', cover_note: note.trim() || null })
    setBusy(false)
    if (error) { setMsg({ tone: 'error', text: /row-level security/i.test(error.message) ? `You are not eligible for this ${label} (it may be closed, past its deadline, or above your CGPA).` : /duplicate/i.test(error.message) ? 'You have already applied.' : error.message }); return }
    setMsg({ tone: 'success', text: `Application sent to ${r.companies?.name ?? 'the company'}.` }); setOpenId(null); setNote(''); await load()
  }

  return <>
    <PageHeader eyebrow="OPPORTUNITIES" title={kind === 'jobs' ? 'Open jobs' : 'Open internships'} subtitle="Match scores compare the skills you added with each requirement. They are explainable guidance, not a hiring decision." />
    <div className="toolbar">
      <input className="search" placeholder="Search title, company, location…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search" />
      <select value={type} onChange={e => setType(e.target.value)} aria-label="Type"><option value="">All types</option>{types.map(t => <option key={t}>{t}</option>)}</select>
      <select value={sort} onChange={e => setSort(e.target.value as any)} aria-label="Sort"><option value="match">Best match</option><option value="new">Newest</option><option value="deadline">Closing soon</option></select>
      <label className="checkline"><input type="checkbox" checked={onlyEligible} onChange={e => setOnlyEligible(e.target.checked)} /> Only ones I can apply to</label>
    </div>
    {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    {have.length === 0 && !loading && <Notice>You have no skills yet — <Link href="/dashboard/skills"><u>add your skills</u></Link> to see match scores.</Notice>}
    {loading ? <Loading /> : shown.length === 0 ? <Empty title={`No ${kind} match your filters`}>Try clearing the search, or check back later.</Empty> :
      <div className="oppgrid">{shown.map(r => <article className="card opp" key={r.id}>
        <div className="opphead"><div><h3>{r.title}</h3><div className="muted">{r.companies?.name ?? 'Company'}{r.companies?.industry ? ` · ${r.companies.industry}` : ''}</div></div>
          {r.match.percent != null && <div className="matchbadge" title="Skill match"><b>{r.match.percent}%</b><span>match</span></div>}</div>
        <div className="oppmeta"><span>{r.location || r.companies?.location || 'Location not set'}</span>{r.employment_type && <span>{r.employment_type}</span>}<span>{fmtMoney(r.salary_min, r.salary_max)}</span><span>Deadline {fmtDate(r.deadline)}</span>{r.minimum_cgpa != null && <span>Min CGPA {r.minimum_cgpa}</span>}</div>
        {r.description && <p className="oppdesc">{r.description}</p>}
        {r.match.percent != null && <><Meter value={r.match.percent} label="" />
          <div className="chiprow">{r.match.matched.map((s: NeedSkill) => <span key={s.id} className="chip good">✓ {s.name}</span>)}{r.match.partial.map((s: NeedSkill) => <span key={s.id} className="chip warn">~ {s.name} (need {s.level})</span>)}{r.match.missing.map((s: NeedSkill) => <span key={s.id} className="chip bad">✗ {s.name}</span>)}</div></>}
        <div className="oppfoot">
          {applied[r.id] ? <><StatusPill value={applied[r.id]} /><Link className="btn secondary" href="/dashboard/applications">View application</Link></>
            : r.blocked ? <span className="muted small">{r.blocked}</span>
            : openId === r.id ? <div className="applybox"><label htmlFor={`n${r.id}`} className="small">Cover note (optional)</label><textarea id={`n${r.id}`} maxLength={1500} value={note} onChange={e => setNote(e.target.value)} placeholder="Why are you a good fit?" />
              <div className="actions" style={{ marginTop: 8 }}><button className="btn" disabled={busy} onClick={() => apply(r)}>{busy ? 'Sending…' : 'Submit application'}</button><button className="btn secondary" onClick={() => { setOpenId(null); setNote('') }}>Cancel</button></div></div>
            : <button className="btn" onClick={() => { setOpenId(r.id); setNote('') }}>Apply</button>}
        </div>
      </article>)}</div>}
  </>
}
