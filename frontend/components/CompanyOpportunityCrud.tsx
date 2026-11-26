'use client'
import { useCallback, useEffect, useState } from 'react'
import { getCompanyId } from '../lib/auth'
import { errorText, fmtDate, toPayload } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { OpportunityKind, Skill } from '../lib/types'
import { Empty, Loading, Notice, PageHeader, StatusPill } from './ui'

const TYPES: Record<OpportunityKind, string[]> = {
  jobs: ['Full-time', 'Part-time', 'Contract', 'Remote'],
  internships: ['Internship', 'Summer internship', 'Part-time internship', 'Remote internship'],
}
const LINK: Record<OpportunityKind, { table: string; fk: string }> = {
  jobs: { table: 'job_skills', fk: 'job_id' },
  internships: { table: 'internship_skills', fk: 'internship_id' },
}
const EMPTY = { title: '', description: '', location: '', employment_type: '', salary_min: '', salary_max: '', minimum_cgpa: '', deadline: '', status: 'open' }
type Req = { skill_id: number; name: string; level: number }

/** Company job / internship manager, including the required-skills list that powers the student match score. */
export default function CompanyOpportunityCrud({ kind }: { kind: OpportunityKind }) {
  const label = kind === 'jobs' ? 'job' : 'internship'
  const link = LINK[kind]
  const [companyId, setCompanyId] = useState<number | null>(null)
  const [rows, setRows] = useState<any[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [form, setForm] = useState<Record<string, any>>(EMPTY)
  const [reqs, setReqs] = useState<Req[]>([])
  const [pickSkill, setPickSkill] = useState('')
  const [pickLevel, setPickLevel] = useState(3)
  const [editing, setEditing] = useState<any>(null)
  const [msg, setMsg] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (cid: number) => {
    const { data, error } = await supabase().from(kind).select(`*,applications(count),${link.table}(skill_id,required_level,skills(id,name))`).eq('company_id', cid).order('created_at', { ascending: false })
    if (error) setMsg({ tone: 'error', text: error.message }); else setRows(data || [])
    setLoading(false)
  }, [kind, link.table])

  useEffect(() => {
    (async () => {
      const cid = await getCompanyId()
      if (!cid) { setMsg({ tone: 'error', text: 'Company profile not found for this account.' }); setLoading(false); return }
      setCompanyId(cid)
      const { data } = await supabase().from('skills').select('id,name,category').order('name')
      setSkills(data || [])
      await load(cid)
    })().catch(e => { setMsg({ tone: 'error', text: errorText(e) }); setLoading(false) })
  }, [load])

  function reset() { setForm(EMPTY); setReqs([]); setEditing(null) }
  function edit(r: any) {
    setEditing(r)
    setForm({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map(k => [k, r[k] ?? ''])) })
    setReqs((r[link.table] || []).filter((x: any) => x.skills).map((x: any) => ({ skill_id: x.skill_id, name: x.skills.name, level: x.required_level || 3 })))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function addReq() {
    const s = skills.find(x => String(x.id) === pickSkill)
    if (!s || reqs.some(r => r.skill_id === s.id)) return
    setReqs([...reqs, { skill_id: s.id, name: s.name, level: pickLevel }]); setPickSkill('')
  }

  async function save() {
    if (!companyId) return
    if (!String(form.title).trim()) { setMsg({ tone: 'error', text: 'Title is required.' }); return }
    const min = Number(form.salary_min), max = Number(form.salary_max)
    if (form.salary_min !== '' && form.salary_max !== '' && min > max) { setMsg({ tone: 'error', text: 'Minimum salary cannot exceed maximum salary.' }); return }
    if (form.minimum_cgpa !== '' && (Number(form.minimum_cgpa) < 0 || Number(form.minimum_cgpa) > 10)) { setMsg({ tone: 'error', text: 'Minimum CGPA must be between 0 and 10.' }); return }
    setBusy(true); setMsg(null)
    const payload = toPayload(form, ['salary_min', 'salary_max', 'minimum_cgpa'])
    const saved = editing
      ? await supabase().from(kind).update(payload).eq('id', editing.id).select('id').single()
      : await supabase().from(kind).insert({ ...payload, company_id: companyId }).select('id').single()
    if (saved.error) { setBusy(false); setMsg({ tone: 'error', text: saved.error.message }); return }
    const id = saved.data.id
    // Replace the required-skill list.
    const del = await supabase().from(link.table).delete().eq(link.fk, id)
    if (!del.error && reqs.length) {
      const ins = await supabase().from(link.table).insert(reqs.map(r => ({ [link.fk]: id, skill_id: r.skill_id, required_level: r.level })))
      if (ins.error) { setBusy(false); setMsg({ tone: 'error', text: `Saved, but skills failed: ${ins.error.message}` }); await load(companyId); return }
    }
    setBusy(false)
    setMsg({ tone: 'success', text: `${label[0].toUpperCase() + label.slice(1)} ${editing ? 'updated' : 'created'}.` })
    reset(); await load(companyId)
  }

  async function remove(id: number) {
    if (!companyId || !confirm(`Delete this ${label}? Applications to it will be deleted as well.`)) return
    const { error } = await supabase().from(kind).delete().eq('id', id)
    setMsg(error ? { tone: 'error', text: error.message } : { tone: 'success', text: 'Deleted.' }); if (!error) await load(companyId)
  }

  async function setStatus(id: number, status: string) {
    if (!companyId) return
    const { error } = await supabase().from(kind).update({ status }).eq('id', id)
    if (error) setMsg({ tone: 'error', text: error.message }); else await load(companyId)
  }

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  return <>
    <PageHeader eyebrow="HIRING" title={`Manage ${kind}`} subtitle={`Publish ${kind}, set eligibility and required skills. Only "open" ${kind} are visible to students.`} />
    <form className="form" style={{ maxWidth: 'none' }} onSubmit={e => { e.preventDefault(); void save() }}>
      <h3 style={{ marginTop: 0 }}>{editing ? `Edit ${label}` : `Create a ${label}`}</h3>
      <div className="formgrid">
        <div><label htmlFor="o-title">Title *</label><input id="o-title" value={form.title} onChange={e => set('title', e.target.value)} /></div>
        <div><label htmlFor="o-loc">Location</label><input id="o-loc" value={form.location} onChange={e => set('location', e.target.value)} placeholder="City or Remote" /></div>
        <div><label htmlFor="o-type">Type</label><select id="o-type" value={form.employment_type} onChange={e => set('employment_type', e.target.value)}><option value="">—</option>{TYPES[kind].map(t => <option key={t}>{t}</option>)}</select></div>
        <div><label htmlFor="o-status">Status</label><select id="o-status" value={form.status} onChange={e => set('status', e.target.value)}><option value="open">open</option><option value="draft">draft</option><option value="closed">closed</option></select></div>
        <div><label htmlFor="o-min">{kind === 'jobs' ? 'Minimum salary' : 'Minimum stipend'}</label><input id="o-min" type="number" min={0} value={form.salary_min} onChange={e => set('salary_min', e.target.value)} /></div>
        <div><label htmlFor="o-max">{kind === 'jobs' ? 'Maximum salary' : 'Maximum stipend'}</label><input id="o-max" type="number" min={0} value={form.salary_max} onChange={e => set('salary_max', e.target.value)} /></div>
        <div><label htmlFor="o-cgpa">Minimum CGPA (0–10)</label><input id="o-cgpa" type="number" step="0.01" min={0} max={10} value={form.minimum_cgpa} onChange={e => set('minimum_cgpa', e.target.value)} /></div>
        <div><label htmlFor="o-deadline">Application deadline</label><input id="o-deadline" type="date" value={form.deadline} onChange={e => set('deadline', e.target.value)} /></div>
        <div className="span2"><label htmlFor="o-desc">Description</label><textarea id="o-desc" value={form.description} onChange={e => set('description', e.target.value)} /></div>
      </div>
      <label>Required skills <span className="muted small">(students see a match score computed from these)</span></label>
      <div className="chiprow">{reqs.length === 0 && <span className="muted small">No skills added yet.</span>}
        {reqs.map(r => <span className="chip" key={r.skill_id}>{r.name} · level {r.level}<button type="button" aria-label={`Remove ${r.name}`} onClick={() => setReqs(reqs.filter(x => x.skill_id !== r.skill_id))}>×</button></span>)}</div>
      <div className="inlinerow">
        <select aria-label="Skill" value={pickSkill} onChange={e => setPickSkill(e.target.value)}><option value="">Choose a skill…</option>{skills.filter(s => !reqs.some(r => r.skill_id === s.id)).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <select aria-label="Required level" value={pickLevel} onChange={e => setPickLevel(Number(e.target.value))}>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>Level {n}</option>)}</select>
        <button type="button" className="btn secondary" onClick={addReq} disabled={!pickSkill}>Add skill</button>
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="actions"><button className="btn" disabled={busy || !companyId}>{busy ? 'Saving…' : editing ? 'Save changes' : `Create ${label}`}</button>{editing && <button type="button" className="btn secondary" onClick={reset}>Cancel</button>}</div>
    </form>
    <div className="sectionhead"><h2>Your {kind} ({rows.length})</h2></div>
    {loading ? <Loading /> : rows.length === 0 ? <Empty title={`No ${kind} yet`}>Create your first {label} above.</Empty> :
      <div className="tablewrap"><table className="table"><thead><tr><th>Title</th><th>Location</th><th>Deadline</th><th>Min CGPA</th><th>Applicants</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}>
          <td><b>{r.title}</b><div className="muted small">{(r[link.table] || []).map((x: any) => x.skills?.name).filter(Boolean).join(', ') || 'No required skills'}</div></td>
          <td>{r.location || '—'}</td><td>{fmtDate(r.deadline)}</td><td>{r.minimum_cgpa ?? '—'}</td><td>{r.applications?.[0]?.count ?? 0}</td>
          <td><StatusPill value={r.status} /></td>
          <td><div className="rowactions"><button className="btn secondary" onClick={() => edit(r)}>Edit</button>{r.status === 'open' ? <button className="btn secondary" onClick={() => setStatus(r.id, 'closed')}>Close</button> : <button className="btn secondary" onClick={() => setStatus(r.id, 'open')}>Open</button>}<button className="btn danger" onClick={() => remove(r.id)}>Delete</button></div></td>
        </tr>)}</tbody></table></div>}
  </>
}
