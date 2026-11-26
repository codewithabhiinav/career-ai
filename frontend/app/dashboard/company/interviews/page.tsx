'use client'
import { useCallback, useEffect, useState } from 'react'
import RolePage from '../../../../components/RolePage'
import { Empty, Loading, Notice, PageHeader, StatusPill } from '../../../../components/ui'
import { getCompanyId } from '../../../../lib/auth'
import { errorText, fmtDateTime } from '../../../../lib/format'
import { supabase } from '../../../../lib/supabase'

function Interviews() {
  const [rows, setRows] = useState<any[]>([])
  const [cid, setCid] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const load = useCallback(async (id: number) => {
    const { data, error } = await supabase().from('interviews').select('*,students(profiles(full_name,email)),applications(id,status,jobs(title),internships(title))').eq('company_id', id).order('scheduled_at')
    if (error) setMsg({ tone: 'error', text: error.message }); else setRows(data || [])
  }, [])
  useEffect(() => { (async () => { const id = await getCompanyId(); if (!id) { setMsg({ tone: 'error', text: 'Company record not found.' }); return } setCid(id); await load(id) })().catch(e => setMsg({ tone: 'error', text: errorText(e) })).finally(() => setLoading(false)) }, [load])

  async function setStatus(r: any, status: string) {
    const { error } = await supabase().from('interviews').update({ status }).eq('id', r.id)
    if (error) { setMsg({ tone: 'error', text: error.message }); return }
    if (cid) await load(cid)
  }
  async function saveNotes(r: any) {
    const notes = prompt('Interview notes (visible to the student):', r.notes || ''); if (notes === null) return
    const { error } = await supabase().from('interviews').update({ notes: notes.trim() || null }).eq('id', r.id)
    setMsg(error ? { tone: 'error', text: error.message } : { tone: 'success', text: 'Notes saved.' }); if (!error && cid) await load(cid)
  }
  async function remove(r: any) {
    if (!confirm('Delete this interview?')) return
    const { error } = await supabase().from('interviews').delete().eq('id', r.id)
    setMsg(error ? { tone: 'error', text: error.message } : null); if (!error && cid) await load(cid)
  }
  return <>
    <PageHeader eyebrow="HIRING" title="Interviews" subtitle="Schedule interviews from the Applicants page. Update their outcome here." />
    {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    {loading ? <Loading /> : rows.length === 0 ? <Empty title="No interviews scheduled">Open an applicant and use “Schedule interview”.</Empty> :
      <div className="tablewrap"><table className="table"><thead><tr><th>Candidate</th><th>For</th><th>When</th><th>Mode</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}><td><b>{r.students?.profiles?.full_name}</b><div className="muted small">{r.students?.profiles?.email}</div></td>
          <td>{r.applications?.jobs?.title || r.applications?.internships?.title}</td><td>{fmtDateTime(r.scheduled_at)}</td>
          <td>{r.mode || '—'}{r.meeting_url && <> · <a href={r.meeting_url} target="_blank" rel="noopener noreferrer">link</a></>}</td>
          <td><select value={r.status} onChange={e => setStatus(r, e.target.value)} aria-label="Interview status"><option>scheduled</option><option>completed</option><option>cancelled</option></select> <StatusPill value={r.status} /></td>
          <td><div className="rowactions"><button className="btn secondary" onClick={() => saveNotes(r)}>Notes</button><button className="btn danger" onClick={() => remove(r)}>Delete</button></div></td></tr>)}</tbody></table></div>}
  </>
}
export default function Page() { return <RolePage roles={['company']}><Interviews /></RolePage> }
