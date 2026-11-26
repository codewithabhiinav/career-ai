'use client'
import { useEffect, useState } from 'react'
import RolePage from '../../../components/RolePage'
import { Loading, Meter, Notice, PageHeader } from '../../../components/ui'
import { currentUser } from '../../../lib/auth'
import { errorText, toPayload } from '../../../lib/format'
import { supabase } from '../../../lib/supabase'

const FIELDS: { k: string; label: string; type?: string; step?: string; area?: boolean }[] = [
  { k: 'full_name', label: 'Full name' }, { k: 'phone', label: 'Phone' }, { k: 'college', label: 'College / university' }, { k: 'degree', label: 'Degree' },
  { k: 'branch', label: 'Branch / major' }, { k: 'graduation_year', label: 'Graduation year', type: 'number' }, { k: 'cgpa', label: 'CGPA (0–10)', type: 'number', step: '0.01' },
]

function Profile() {
  const [f, setF] = useState<Record<string, any>>({})
  const [counts, setCounts] = useState({ education: 0, skills: 0, projects: 0, resumes: 0 })
  const [msg, setMsg] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    (async () => {
      const u = await currentUser(); if (!u) return
      const db = supabase()
      const [p, s] = await Promise.all([db.from('profiles').select('*').eq('id', u.id).maybeSingle(), db.from('students').select('*').eq('profile_id', u.id).maybeSingle()])
      if (!s.data) { setMsg({ tone: 'error', text: 'Student record not found.' }); return }
      setF({ ...p.data, ...s.data })
      const count = async (t: string) => (await db.from(t).select('*', { count: 'exact', head: true }).eq('student_id', s.data.id)).count || 0
      const [education, skills, projects, resumes] = await Promise.all([count('education'), count('student_skills'), count('projects'), count('resumes')])
      setCounts({ education, skills, projects, resumes })
    })().catch(e => setMsg({ tone: 'error', text: errorText(e) })).finally(() => setLoading(false))
  }, [])

  const checks = [...FIELDS.map(x => ({ label: x.label, done: Boolean(String(f[x.k] ?? '').trim()) })), { label: 'Bio', done: Boolean(String(f.bio ?? '').trim()) },
    { label: 'At least one education record', done: counts.education > 0 }, { label: 'At least 3 skills', done: counts.skills >= 3 }, { label: 'A project', done: counts.projects > 0 }, { label: 'A resume', done: counts.resumes > 0 }]
  const pct = Math.round(100 * checks.filter(c => c.done).length / checks.length)

  async function save() {
    const cg = f.cgpa === '' || f.cgpa == null ? null : Number(f.cgpa)
    if (cg != null && (Number.isNaN(cg) || cg < 0 || cg > 10)) { setMsg({ tone: 'error', text: 'CGPA must be a number between 0 and 10.' }); return }
    if (!String(f.full_name ?? '').trim()) { setMsg({ tone: 'error', text: 'Full name is required.' }); return }
    setBusy(true); setMsg(null)
    const u = await currentUser(); if (!u) return
    const a = await supabase().from('profiles').update({ full_name: String(f.full_name).trim(), phone: String(f.phone ?? '').trim() || null }).eq('id', u.id)
    const b = await supabase().from('students').update(toPayload({ college: f.college, degree: f.degree, branch: f.branch, graduation_year: f.graduation_year, cgpa: f.cgpa, bio: f.bio }, ['graduation_year', 'cgpa'])).eq('profile_id', u.id)
    setBusy(false)
    const e = a.error || b.error
    setMsg(e ? { tone: 'error', text: e.message } : { tone: 'success', text: 'Profile saved.' })
  }

  if (loading) return <Loading />
  return <>
    <PageHeader eyebrow="MY PROFILE" title="My profile" subtitle="Companies you apply to see this information. CGPA is used for eligibility checks." />
    <div className="card" style={{ marginBottom: 18 }}><b>Profile completeness</b><Meter value={pct} />
      <div className="chiprow">{checks.filter(c => !c.done).map(c => <span className="chip warn" key={c.label}>Add: {c.label}</span>)}{pct === 100 && <span className="chip good">Complete — nice work!</span>}</div></div>
    <form className="form" style={{ maxWidth: 'none' }} onSubmit={e => { e.preventDefault(); void save() }}>
      <div className="formgrid">
        {FIELDS.map(x => <div key={x.k}><label htmlFor={`p-${x.k}`}>{x.label}</label><input id={`p-${x.k}`} type={x.type || 'text'} step={x.step} value={f[x.k] ?? ''} onChange={e => setF({ ...f, [x.k]: e.target.value })} /></div>)}
        <div><label>Email</label><input value={f.email ?? ''} disabled /></div>
        <div className="span2"><label htmlFor="p-bio">Bio</label><textarea id="p-bio" value={f.bio ?? ''} onChange={e => setF({ ...f, bio: e.target.value })} placeholder="A short summary of your goals and strengths" /></div>
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
    </form>
  </>
}
export default function Page() { return <RolePage roles={['student']}><Profile /></RolePage> }
