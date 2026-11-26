'use client'
import { useEffect, useMemo, useState } from 'react'
import RolePage from '../../../components/RolePage'
import { Empty, Loading, Notice, PageHeader } from '../../../components/ui'
import { errorText } from '../../../lib/format'
import { supabase } from '../../../lib/supabase'
import { getStudentId } from '../../../lib/auth'

function Courses() {
  const [rows, setRows] = useState<any[]>([])
  const [mine, setMine] = useState<Set<number>>(new Set())
  const [q, setQ] = useState('')
  const [level, setLevel] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase().from('courses').select('*,course_skills(skills(id,name))').order('title')
      if (error) { setErr(error.message); return }
      setRows(data || [])
      const sid = await getStudentId()
      if (sid) { const { data: s } = await supabase().from('student_skills').select('skill_id').eq('student_id', sid); setMine(new Set((s || []).map((x: any) => x.skill_id))) }
    })().catch(e => setErr(errorText(e))).finally(() => setLoading(false))
  }, [])
  const levels = useMemo(() => [...new Set(rows.map(r => r.level).filter(Boolean))] as string[], [rows])
  const shown = rows.filter(r => (!level || r.level === level) && `${r.title} ${r.provider} ${r.description}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => gaps(b) - gaps(a))
  function gaps(r: any) { return (r.course_skills || []).filter((x: any) => x.skills && !mine.has(x.skills.id)).length }
  return <>
    <PageHeader eyebrow="LEARNING" title="Courses" subtitle="Courses that teach skills you do not have yet are listed first." />
    <div className="toolbar"><input className="search" placeholder="Search courses…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search" /><select value={level} onChange={e => setLevel(e.target.value)} aria-label="Level"><option value="">All levels</option>{levels.map(l => <option key={l}>{l}</option>)}</select></div>
    {err && <Notice tone="error">{err}</Notice>}
    {loading ? <Loading /> : shown.length === 0 ? <Empty title="No courses found" /> :
      <div className="grid">{shown.map(c => <article className="card" key={c.id}>
        <h3>{c.title}</h3><div className="muted small">{[c.provider, c.level].filter(Boolean).join(' · ')}</div>
        <p className="muted">{c.description}</p>
        <div className="chiprow">{(c.course_skills || []).filter((x: any) => x.skills).map((x: any) => <span key={x.skills.id} className={`chip ${mine.has(x.skills.id) ? 'good' : 'warn'}`}>{mine.has(x.skills.id) ? '✓' : '+'} {x.skills.name}</span>)}</div>
        {c.url && <div className="actions"><a className="btn secondary" href={c.url} target="_blank" rel="noopener noreferrer">Open course ↗</a></div>}
      </article>)}</div>}
  </>
}
export default function Page() { return <RolePage><Courses /></RolePage> }
