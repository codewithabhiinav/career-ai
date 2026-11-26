'use client'
import { useCallback, useEffect, useState } from 'react'
import RolePage from '../../../components/RolePage'
import { Empty, Loading, Notice, PageHeader, StatusPill } from '../../../components/ui'
import { getStudentId } from '../../../lib/auth'
import { errorText, fmtDate } from '../../../lib/format'
import { supabase } from '../../../lib/supabase'

function Applications() {
  const [rows, setRows] = useState<any[]>([])
  const [filter, setFilter] = useState('')
  const [msg, setMsg] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const sid = await getStudentId()
    if (!sid) { setMsg({ tone: 'error', text: 'Student profile not found.' }); setLoading(false); return }
    const { data, error } = await supabase().from('applications')
      .select('id,status,cover_note,applied_at,jobs(title,location,companies(name)),internships(title,location,companies(name)),interviews(scheduled_at,mode,status)')
      .eq('student_id', sid).order('applied_at', { ascending: false })
    if (error) setMsg({ tone: 'error', text: error.message }); else setRows(data || [])
    setLoading(false)
  }, [])
  useEffect(() => { load().catch(e => { setMsg({ tone: 'error', text: errorText(e) }); setLoading(false) }) }, [load])

  async function withdraw(id: number) {
    if (!confirm('Withdraw this application? This cannot be undone.')) return
    const { error } = await supabase().from('applications').update({ status: 'withdrawn' }).eq('id', id)
    setMsg(error ? { tone: 'error', text: error.message } : { tone: 'success', text: 'Application withdrawn.' }); if (!error) await load()
  }

  const shown = filter ? rows.filter(r => r.status === filter) : rows
  const counts = rows.reduce<Record<string, number>>((m, r) => ({ ...m, [r.status]: (m[r.status] || 0) + 1 }), {})
  return <>
    <PageHeader eyebrow="OPPORTUNITIES" title="My applications" subtitle="Track every application and its current stage." />
    <div className="chiprow" style={{ marginBottom: 14 }}>
      <button className={`chip clickable ${filter === '' ? 'on' : ''}`} onClick={() => setFilter('')}>All ({rows.length})</button>
      {Object.entries(counts).map(([s, n]) => <button key={s} className={`chip clickable ${filter === s ? 'on' : ''}`} onClick={() => setFilter(s)}>{s} ({n})</button>)}
    </div>
    {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    {loading ? <Loading /> : shown.length === 0 ? <Empty title="No applications yet">Browse open jobs and internships and apply to get started.</Empty> :
      <div className="tablewrap"><table className="table"><thead><tr><th>Opportunity</th><th>Company</th><th>Status</th><th>Applied</th><th>Interview</th><th /></tr></thead>
        <tbody>{shown.map(a => {
          const o = a.jobs || a.internships; const iv = (a.interviews || []).find((i: any) => i.status === 'scheduled')
          return <tr key={a.id}>
            <td><b>{o?.title ?? 'Removed opportunity'}</b><div className="muted small">{a.jobs ? 'Job' : 'Internship'}{o?.location ? ` · ${o.location}` : ''}</div></td>
            <td>{o?.companies?.name ?? '—'}</td><td><StatusPill value={a.status} /></td><td>{fmtDate(a.applied_at)}</td>
            <td>{iv ? `${new Date(iv.scheduled_at).toLocaleString()} (${iv.mode || 'TBD'})` : '—'}</td>
            <td>{['applied', 'shortlisted', 'interview'].includes(a.status) && <button className="btn secondary" onClick={() => withdraw(a.id)}>Withdraw</button>}</td></tr>
        })}</tbody></table></div>}
  </>
}
export default function Page() { return <RolePage roles={['student']}><Applications /></RolePage> }
