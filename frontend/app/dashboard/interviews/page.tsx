'use client'
import { useEffect, useState } from 'react'
import RolePage from '../../../components/RolePage'
import { Empty, Loading, Notice, PageHeader, StatusPill } from '../../../components/ui'
import { getStudentId } from '../../../lib/auth'
import { errorText, fmtDateTime } from '../../../lib/format'
import { supabase } from '../../../lib/supabase'

function Interviews() {
  const [rows, setRows] = useState<any[]>([])
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    (async () => {
      const sid = await getStudentId()
      if (!sid) { setErr('Student profile not found.'); return }
      // interviews -> companies and interviews -> applications are direct foreign keys (the old query joined companies through applications, which does not exist).
      const { data, error } = await supabase().from('interviews').select('*,companies(name),applications(jobs(title),internships(title))').eq('student_id', sid).order('scheduled_at')
      if (error) setErr(error.message); else setRows(data || [])
    })().catch(e => setErr(errorText(e))).finally(() => setLoading(false))
  }, [])
  const upcoming = rows.filter(r => r.status === 'scheduled' && new Date(r.scheduled_at) >= new Date())
  const past = rows.filter(r => !upcoming.includes(r))
  const table = (list: any[]) => <div className="tablewrap"><table className="table"><thead><tr><th>Opportunity</th><th>Company</th><th>When</th><th>Mode</th><th>Link</th><th>Status</th><th>Notes</th></tr></thead>
    <tbody>{list.map(x => <tr key={x.id}><td>{x.applications?.jobs?.title || x.applications?.internships?.title || '—'}</td><td>{x.companies?.name}</td><td>{fmtDateTime(x.scheduled_at)}</td><td>{x.mode || '—'}</td>
      <td>{x.meeting_url ? <a href={x.meeting_url} target="_blank" rel="noopener noreferrer">Join</a> : '—'}</td><td><StatusPill value={x.status} /></td><td style={{ whiteSpace: 'normal', minWidth: 160 }}>{x.notes || '—'}</td></tr>)}</tbody></table></div>
  return <>
    <PageHeader eyebrow="OPPORTUNITIES" title="Interviews" subtitle="Interviews scheduled by companies appear here." />
    {err && <Notice tone="error">{err}</Notice>}
    {loading ? <Loading /> : rows.length === 0 ? <Empty title="No interviews yet">When a company schedules an interview for one of your applications, it will show up here.</Empty> : <>
      <div className="sectionhead"><h2>Upcoming ({upcoming.length})</h2></div>{upcoming.length ? table(upcoming) : <p className="muted">Nothing upcoming.</p>}
      {past.length > 0 && <><div className="sectionhead"><h2>Past &amp; cancelled</h2></div>{table(past)}</>}</>}
  </>
}
export default function Page() { return <RolePage roles={['student']}><Interviews /></RolePage> }
