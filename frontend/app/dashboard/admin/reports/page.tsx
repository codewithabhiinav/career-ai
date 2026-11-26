'use client'
import { useEffect, useState } from 'react'
import RolePage from '../../../../components/RolePage'
import { Loading, Notice, PageHeader } from '../../../../components/ui'
import { downloadText, errorText, toCsv } from '../../../../lib/format'
import { supabase } from '../../../../lib/supabase'

type Rows = Record<string, any>[]
function Table({ title, rows, file }: { title: string; rows: Rows; file: string }) {
  const cols = rows[0] ? Object.keys(rows[0]) : []
  return <section style={{ marginTop: 26 }}>
    <div className="sectionhead"><h2>{title}</h2>{rows.length > 0 && <button className="btn secondary" onClick={() => downloadText(`${file}.csv`, toCsv(rows))}>Download CSV</button>}</div>
    {rows.length === 0 ? <p className="muted">No data yet.</p> : <div className="tablewrap"><table className="table"><thead><tr>{cols.map(c => <th key={c}>{c.replaceAll('_', ' ')}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{cols.map(c => <td key={c}>{String(r[c] ?? '—')}</td>)}</tr>)}</tbody></table></div>}
  </section>
}

function Reports() {
  const [d, setD] = useState<Record<string, Rows> | null>(null); const [err, setErr] = useState('')
  useEffect(() => {
    (async () => {
      const db = supabase()
      const names: [string, string, string][] = [['funnel', 'v_application_funnel', 'total'], ['college', 'v_placement_by_college', 'students'], ['demand', 'v_skill_demand', 'opportunities_requiring_skill'], ['companies', 'v_company_summary', 'applications']]
      const out: Record<string, Rows> = {}
      for (const [k, view, order] of names) {
        const { data, error } = await db.from(view).select('*').order(order, { ascending: false })
        if (error) throw new Error(`${view}: ${error.message}${/does not exist|schema cache/i.test(error.message) ? ' — run database/06_views.sql in the Supabase SQL Editor.' : ''}`)
        out[k] = data || []
      }
      setD(out)
    })().catch(e => setErr(errorText(e)))
  }, [])
  if (err) return <><PageHeader eyebrow="ADMINISTRATION" title="Reports" /><Notice tone="error">{err}</Notice></>
  if (!d) return <Loading />
  const total = d.funnel.reduce((a, r) => a + Number(r.total), 0) || 1
  return <>
    <PageHeader eyebrow="ADMINISTRATION" title="Reports" subtitle="Computed in PostgreSQL views (see database/06_views.sql). Figures are exact database counts — not AI estimates." />
    <section className="card"><h3>Application funnel</h3>
      {d.funnel.length === 0 ? <p className="muted">No applications yet.</p> : d.funnel.map(r => <div className="barrow" key={r.status}><span>{r.status}</span><div className="bar"><i style={{ width: `${(100 * r.total) / total}%` }} /></div><b>{r.total}</b></div>)}</section>
    <Table title="Placement by college" rows={d.college} file="placement_by_college" />
    <Table title="Skill demand vs supply" rows={d.demand} file="skill_demand" />
    <Table title="Company hiring summary" rows={d.companies} file="company_summary" />
  </>
}
export default function Page() { return <RolePage roles={['admin']}><Reports /></RolePage> }
