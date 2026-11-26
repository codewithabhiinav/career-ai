'use client'
import { useCallback, useEffect, useState } from 'react'
import RolePage from '../../../components/RolePage'
import { Empty, Loading, Notice, PageHeader } from '../../../components/ui'
import { getStudentId } from '../../../lib/auth'
import { errorText, fmtDateTime } from '../../../lib/format'
import { supabase } from '../../../lib/supabase'

const MAX = 5 * 1024 * 1024
const OK_EXT = /\.(pdf|doc|docx)$/i

function Resumes() {
  const [sid, setSid] = useState<number | null>(null)
  const [rows, setRows] = useState<any[]>([])
  const [msg, setMsg] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (id: number) => {
    const { data, error } = await supabase().from('resumes').select('*').eq('student_id', id).order('created_at', { ascending: false })
    if (error) setMsg({ tone: 'error', text: error.message }); else setRows(data || [])
  }, [])
  useEffect(() => {
    (async () => { const id = await getStudentId(); if (!id) { setMsg({ tone: 'error', text: 'Student profile not found.' }); return } setSid(id); await load(id) })()
      .catch(e => setMsg({ tone: 'error', text: errorText(e) })).finally(() => setLoading(false))
  }, [load])

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file || !sid) return
    if (!OK_EXT.test(file.name)) { setMsg({ tone: 'error', text: 'Only PDF, DOC or DOCX files are allowed.' }); return }
    if (file.size > MAX) { setMsg({ tone: 'error', text: 'The file is larger than 5 MB.' }); return }
    setBusy(true); setMsg(null)
    const safe = file.name.replace(/[^\w.\- ]+/g, '_')
    const path = `${sid}/${Date.now()}-${safe}`
    const up = await supabase().storage.from('resumes').upload(path, file, { contentType: file.type || undefined })
    if (up.error) { setBusy(false); setMsg({ tone: 'error', text: up.error.message + ' — make sure 02_rls.sql was run (it creates the private "resumes" bucket).' }); return }
    const { error } = await supabase().from('resumes').insert({ student_id: sid, file_name: file.name, storage_path: path })
    if (error) await supabase().storage.from('resumes').remove([path])
    setBusy(false)
    setMsg(error ? { tone: 'error', text: error.message } : { tone: 'success', text: 'Resume uploaded.' }); await load(sid)
  }

  async function open(row: any) {
    const { data, error } = await supabase().storage.from('resumes').createSignedUrl(row.storage_path, 60)
    if (error || !data) setMsg({ tone: 'error', text: error?.message || 'Could not create a download link.' }); else window.open(data.signedUrl, '_blank', 'noopener')
  }
  async function del(row: any) {
    if (!sid || !confirm(`Delete ${row.file_name}?`)) return
    await supabase().storage.from('resumes').remove([row.storage_path])
    const { error } = await supabase().from('resumes').delete().eq('id', row.id)
    setMsg(error ? { tone: 'error', text: error.message } : { tone: 'success', text: 'Resume deleted.' }); await load(sid)
  }

  return <>
    <PageHeader eyebrow="MY PROFILE" title="Resumes" subtitle="Files are private. Companies can open them only after you apply to one of their opportunities." />
    <div className="form" style={{ maxWidth: 'none' }}>
      <label htmlFor="resume-file">Upload PDF / DOC / DOCX (max 5 MB)</label>
      <input id="resume-file" type="file" accept=".pdf,.doc,.docx" onChange={upload} disabled={busy || !sid} />
      {busy && <Loading label="Uploading…" />}
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    </div>
    <div className="sectionhead"><h2>Your files ({rows.length})</h2></div>
    {loading ? <Loading /> : rows.length === 0 ? <Empty title="No resume uploaded">Upload a resume so companies can review it with your application.</Empty> :
      <div className="tablewrap"><table className="table"><thead><tr><th>File</th><th>Uploaded</th><th>Actions</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}><td>{r.file_name}</td><td>{fmtDateTime(r.created_at)}</td><td><div className="rowactions"><button className="btn secondary" onClick={() => open(r)}>Open</button><button className="btn danger" onClick={() => del(r)}>Delete</button></div></td></tr>)}</tbody></table></div>}
  </>
}
export default function Page() { return <RolePage roles={['student']}><Resumes /></RolePage> }
