'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { pick, toPayload } from '../lib/format'
import { supabase } from '../lib/supabase'
import { Empty, Loading, Notice, PageHeader } from './ui'

export type AdminField = {
  name: string; label: string
  type?: 'text' | 'number' | 'date' | 'textarea' | 'select' | 'lookup' | 'datetime'
  options?: string[]                       // for type 'select'
  lookup?: { table: string; select: string; label: (row: any) => string }   // for type 'lookup'
  required?: boolean
}
export type AdminColumn = { key: string; label: string; render?: (row: any) => React.ReactNode }

/** Generic admin table: search, create, edit, delete. Empty strings become NULL and numbers are converted before saving. */
export default function AdminCrud({ table, title, subtitle, select = '*', columns, fields, orderBy = 'id', allowCreate = true, allowDelete = true }: {
  table: string; title: string; subtitle?: string; select?: string
  columns: AdminColumn[]; fields: AdminField[]; orderBy?: string
  allowCreate?: boolean; allowDelete?: boolean
}) {
  const [rows, setRows] = useState<any[]>([])
  const [form, setForm] = useState<Record<string, any>>({})
  const [editing, setEditing] = useState<any>(null)
  const [lookups, setLookups] = useState<Record<string, { value: string; label: string }[]>>({})
  const [msg, setMsg] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null)
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data, error } = await supabase().from(table).select(select).order(orderBy, { ascending: false })
    if (error) setMsg({ tone: 'error', text: error.message }); else setRows(data || [])
    setLoading(false)
  }, [table, select, orderBy])

  useEffect(() => {
    void load()
    fields.filter(f => f.type === 'lookup' && f.lookup).forEach(async f => {
      const { data } = await supabase().from(f.lookup!.table).select(f.lookup!.select).order('id')
      setLookups(l => ({ ...l, [f.name]: (data || []).map((r: any) => ({ value: String(r.id), label: f.lookup!.label(r) })) }))
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load])

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return rows
    return rows.filter(r => columns.some(c => String(c.render ? '' : pick(r, c.key) ?? '').toLowerCase().includes(needle) || JSON.stringify(r).toLowerCase().includes(needle)))
  }, [rows, q, columns])

  function startEdit(r: any) {
    const f: Record<string, any> = {}
    fields.forEach(x => { const v = r[x.name]; f[x.name] = x.type === 'datetime' && v ? String(v).slice(0, 16) : v ?? '' })
    setEditing(r); setForm(f); window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function save() {
    const missing = fields.find(f => f.required && !String(form[f.name] ?? '').trim())
    if (missing) { setMsg({ tone: 'error', text: `${missing.label} is required.` }); return }
    setBusy(true); setMsg(null)
    const values: Record<string, unknown> = {}
    fields.forEach(f => { values[f.name] = form[f.name] })
    const numeric = fields.filter(f => f.type === 'number' || f.type === 'lookup').map(f => f.name)
    const payload = toPayload(values, numeric)
    fields.filter(f => f.type === 'datetime').forEach(f => { if (payload[f.name]) payload[f.name] = new Date(String(payload[f.name])).toISOString() })
    const { error } = editing ? await supabase().from(table).update(payload).eq('id', editing.id) : await supabase().from(table).insert(payload)
    setBusy(false)
    if (error) { setMsg({ tone: 'error', text: error.message }); return }
    setMsg({ tone: 'success', text: editing ? 'Saved.' : 'Created.' })
    setForm({}); setEditing(null); await load()
  }

  async function remove(id: number) {
    if (!confirm('Delete this record? Related records may be deleted too.')) return
    const { error } = await supabase().from(table).delete().eq('id', id)
    setMsg(error ? { tone: 'error', text: error.message } : { tone: 'success', text: 'Deleted.' }); if (!error) await load()
  }

  const showForm = editing || allowCreate
  return <>
    <PageHeader eyebrow="ADMINISTRATION" title={title} subtitle={subtitle} />
    {showForm && <form className="form" style={{ maxWidth: 'none' }} onSubmit={e => { e.preventDefault(); void save() }}>
      <h3 style={{ marginTop: 0 }}>{editing ? `Edit ${title.toLowerCase()} #${editing.id}` : `Add to ${title.toLowerCase()}`}</h3>
      <div className="formgrid">
        {fields.map(f => <div key={f.name} className={f.type === 'textarea' ? 'span2' : ''}>
          <label htmlFor={`a-${f.name}`}>{f.label}{f.required && ' *'}</label>
          {f.type === 'textarea' ? <textarea id={`a-${f.name}`} value={form[f.name] ?? ''} onChange={e => setForm({ ...form, [f.name]: e.target.value })} />
            : f.type === 'select' ? <select id={`a-${f.name}`} value={form[f.name] ?? ''} onChange={e => setForm({ ...form, [f.name]: e.target.value })}><option value="">—</option>{f.options!.map(o => <option key={o}>{o}</option>)}</select>
            : f.type === 'lookup' ? <select id={`a-${f.name}`} value={form[f.name] ?? ''} onChange={e => setForm({ ...form, [f.name]: e.target.value })}><option value="">Select…</option>{(lookups[f.name] || []).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            : <input id={`a-${f.name}`} type={f.type === 'datetime' ? 'datetime-local' : f.type || 'text'} step={f.type === 'number' ? 'any' : undefined} value={form[f.name] ?? ''} onChange={e => setForm({ ...form, [f.name]: e.target.value })} />}
        </div>)}
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="actions"><button className="btn" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create'}</button>{editing && <button type="button" className="btn secondary" onClick={() => { setEditing(null); setForm({}) }}>Cancel</button>}</div>
    </form>}
    {!showForm && msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    <div className="sectionhead"><h2>{rows.length} record{rows.length === 1 ? '' : 's'}</h2><input className="search" style={{ maxWidth: 280 }} placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search records" /></div>
    {loading ? <Loading /> : shown.length === 0 ? <Empty title="No records found" /> :
      <div className="tablewrap"><table className="table"><thead><tr>{columns.map(c => <th key={c.key}>{c.label}</th>)}<th>Actions</th></tr></thead>
        <tbody>{shown.map(r => <tr key={r.id}>
          {columns.map(c => <td key={c.key}>{c.render ? c.render(r) : String(pick(r, c.key) ?? '—')}</td>)}
          <td><div className="rowactions"><button className="btn secondary" onClick={() => startEdit(r)}>Edit</button>{allowDelete && <button className="btn danger" onClick={() => remove(r.id)}>Delete</button>}</div></td>
        </tr>)}</tbody></table></div>}
  </>
}

