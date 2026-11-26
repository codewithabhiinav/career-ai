'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import RolePage from '../../../components/RolePage'
import { Empty, Loading, Meter, Notice, PageHeader } from '../../../components/ui'
import { getStudentId } from '../../../lib/auth'
import { errorText } from '../../../lib/format'
import { supabase } from '../../../lib/supabase'

function Careers() {
  const [paths, setPaths] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [mine, setMine] = useState<Map<number, number> | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    (async () => {
      const db = supabase()
      const [p, c, sid] = await Promise.all([
        db.from('career_paths').select('*,career_skills(importance,skills(id,name))').order('name'),
        db.from('courses').select('id,title,url,course_skills(skill_id)'), getStudentId()])
      if (p.error) { setErr(p.error.message); return }
      setPaths(p.data || []); setCourses(c.data || [])
      if (sid) { const { data } = await db.from('student_skills').select('skill_id,proficiency').eq('student_id', sid); setMine(new Map((data || []).map((x: any) => [x.skill_id, x.proficiency]))) }
    })().catch(e => setErr(errorText(e))).finally(() => setLoading(false))
  }, [])

  function analyse(p: any) {
    const need = (p.career_skills || []).filter((x: any) => x.skills) as { importance: number; skills: { id: number; name: string } }[]
    if (!mine || !need.length) return null
    const totalW = need.reduce((a, n) => a + n.importance, 0)
    const gotW = need.filter(n => mine.has(n.skills.id)).reduce((a, n) => a + n.importance, 0)
    const missing = need.filter(n => !mine.has(n.skills.id)).sort((a, b) => b.importance - a.importance)
    const recs = courses.filter(c => (c.course_skills || []).some((cs: any) => missing.some(m => m.skills.id === cs.skill_id))).slice(0, 3)
    return { pct: Math.round(100 * gotW / totalW), missing, recs }
  }
  return <>
    <PageHeader eyebrow="LEARNING" title="Career paths" subtitle="Skills each path values (weighted by importance) and how far your current skills cover them." />
    {err && <Notice tone="error">{err}</Notice>}
    {mine && mine.size === 0 && <Notice>You have not added any skills yet — <Link href="/dashboard/skills"><u>add skills</u></Link> to see how well you fit each path.</Notice>}
    {loading ? <Loading /> : paths.length === 0 ? <Empty title="No career paths yet">An administrator can add them.</Empty> :
      <div className="grid">{paths.map(p => { const a = analyse(p); return <article className="card" key={p.id}>
        <h3>{p.name}</h3><p className="muted">{p.description}</p>
        {a && <><div className="small muted">Your coverage</div><Meter value={a.pct} /></>}
        <div className="chiprow">{(p.career_skills || []).filter((x: any) => x.skills).sort((x: any, y: any) => y.importance - x.importance).map((x: any) => <span key={x.skills.id} className={`chip ${mine ? (mine.has(x.skills.id) ? 'good' : 'bad') : ''}`}>{x.skills.name} · {x.importance}/5</span>)}</div>
        {a && a.missing.length > 0 && <><button className="btn secondary" style={{ marginTop: 12 }} onClick={() => setOpen(open === p.id ? null : p.id)}>{open === p.id ? 'Hide' : 'Show'} skill gap &amp; courses</button>
          {open === p.id && <div style={{ marginTop: 10 }}><b className="small">Skills to build next:</b> <span className="muted small">{a.missing.slice(0, 4).map(m => m.skills.name).join(', ')}</span>
            {a.recs.length > 0 && <ul className="small">{a.recs.map(c => <li key={c.id}>{c.url ? <a href={c.url} target="_blank" rel="noopener noreferrer">{c.title}</a> : c.title}</li>)}</ul>}</div>}</>}
      </article> })}</div>}
  </>
}
export default function Page() { return <RolePage><Careers /></RolePage> }
