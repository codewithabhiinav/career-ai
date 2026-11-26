'use client'
import { useCallback, useEffect, useState } from 'react'
import { getStudentId } from '../lib/auth'
import { errorText, toPayload } from '../lib/format'
import { supabase } from '../lib/supabase'
import { Empty, Loading, Notice, PageHeader } from './ui'

export type CrudField = { name: string; label: string; type?: 'text' | 'number' | 'date' | 'url' | 'textarea'; required?: boolean; placeholder?: string }

/** Student-owned records (education, projects, certifications): add / edit / delete with validation. */
export default function CrudList({ table, title, subtitle, columns, fields }: {
  table: string; title: string; subtitle?: string
  columns: { key: string; label: string }[]
  fields: CrudField[]
}) {
  const [studentId, setStudentId] = useState<number | null>(null)
  const [rows, setRows] = useState<any[]>([])
  const [form, setForm] = useState<Record<string, any>>({})
  const [editing, setEditing] = useState<any>(null)
  const [msg, setMsg] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (sid: number) => {
    const { data, error } = await supabase().from(table).select('*').eq('student_id', sid).order('created_at', { ascending: false })
    if (error) setMsg({ tone: 'error', text: error.message }); else setRows(data || [])
    setLoading(false)
  }, [table])

  useEffect(() => {
    (async () => {
      const sid = await getStudentId()
      if (!sid) { setMsg({ tone: 'error', text: 'Student profile not found for this account.' }); setLoading(false); return }
      setStudentId(sid); await load(sid)
    })().catch(e => { setMsg({ tone: 'error', text: errorText(e) }); setLoading(false) })
  }, [load])

  const numeric = fields.filter(f => f.type === 'number').map(f => f.name)

  async function save() {
    if (!studentId) return
    const missing = fields.find(f => f.required && !String(form[f.name] ?? '').trim())
    if (missing) { setMsg({ tone: 'error', text: `${missing.label} is required.` }); return }
    setBusy(true); setMsg(null)
    const values: Record<string, unknown> = {}
    fields.forEach(f => { values[f.name] = form[f.name] })
    const payload = toPayload(values, numeric)
    const q = editing ? supabase().from(table).update(payload).eq('id', editing.id) : supabase().from(table).insert({ ...payload, student_id: studentId })
    const { error } = await q
    setBusy(false)
    if (error) { setMsg({ tone: 'error', text: error.message }); return }
    setMsg({ tone: 'success', text: editing ? 'Record updated.' : 'Record added.' })
    setForm({}); setEditing(null); await load(studentId)
  }

  async function remove(id: number) {
    if (!studentId || !confirm('Delete this record?')) return
    const { error } = await supabase().from(table).delete().eq('id', id)
    if (error) setMsg({ tone: 'error', text: error.message }); else { setMsg({ tone: 'success', text: 'Record deleted.' }); await load(studentId) }
  }

  return <>
    <PageHeader eyebrow="MY PROFILE" title={title} subtitle={subtitle} />
    <form className="form" onSubmit={e => { e.preventDefault(); void save() }} style={{ maxWidth: 'none' }}>
      <h3 style={{ marginTop: 0 }}>{editing ? 'Edit record' : 'Add a record'}</h3>
      <div className="formgrid">
        {fields.map(f => <div key={f.name} className={f.type === 'textarea' ? 'span2' : ''}>
          <label htmlFor={`f-${f.name}`}>{f.label}{f.required && ' *'}</label>
          {f.type === 'textarea'
            ? <textarea id={`f-${f.name}`} value={form[f.name] ?? ''} placeholder={f.placeholder} onChange={e => setForm({ ...form, [f.name]: e.target.value })} />
            : <input id={`f-${f.name}`} type={f.type || 'text'} value={form[f.name] ?? ''} placeholder={f.placeholder} onChange={e => setForm({ ...form, [f.name]: e.target.value })} />}
        </div>)}
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="actions">
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : editing ? 'Update' : 'Add'}</button>
        {editing && <button type="button" className="btn secondary" onClick={() => { setEditing(null); setForm({}) }}>Cancel</button>}
      </div>
    </form>
    <div className="sectionhead"><h2>Your records ({rows.length})</h2></div>
    {loading ? <Loading /> : rows.length === 0 ? <Empty title="Nothing here yet">Add your first record using the form above.</Empty> :
      <div className="tablewrap"><table className="table"><thead><tr>{columns.map(c => <th key={c.key}>{c.label}</th>)}<th>Actions</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}>
          {columns.map(c => <td key={c.key} style={{ whiteSpace: 'normal', minWidth: 110 }}>{String(r[c.key] ?? '—')}</td>)}
          <td><div className="rowactions"><button className="btn secondary" onClick={() => { setEditing(r); setForm(r); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Edit</button><button className="btn danger" onClick={() => remove(r.id)}>Delete</button></div></td>
        </tr>)}</tbody></table></div>}
  </>
}
