'use client'
import { useEffect, useState } from 'react'
import RolePage from '../../../components/RolePage'
import { Loading, Notice, PageHeader } from '../../../components/ui'
import { getCompanyId } from '../../../lib/auth'
import { errorText, toPayload } from '../../../lib/format'
import { supabase } from '../../../lib/supabase'

function CompanyProfile() {
  const [id, setId] = useState<number | null>(null)
  const [f, setF] = useState<Record<string, any>>({})
  const [msg, setMsg] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null)
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false)
  useEffect(() => {
    (async () => {
      const cid = await getCompanyId(); if (!cid) { setMsg({ tone: 'error', text: 'Company record not found.' }); return }
      setId(cid); const { data } = await supabase().from('companies').select('*').eq('id', cid).maybeSingle(); setF(data || {})
    })().catch(e => setMsg({ tone: 'error', text: errorText(e) })).finally(() => setLoading(false))
  }, [])
  async function save() {
    if (!id) return
    if (!String(f.name ?? '').trim()) { setMsg({ tone: 'error', text: 'Company name is required.' }); return }
    setBusy(true)
    const { error } = await supabase().from('companies').update(toPayload({ name: f.name, website: f.website, industry: f.industry, location: f.location, description: f.description })).eq('id', id)
    setBusy(false); setMsg(error ? { tone: 'error', text: error.message } : { tone: 'success', text: 'Company profile saved.' })
  }
  if (loading) return <Loading />
  return <>
    <PageHeader eyebrow="COMPANY" title="Company profile" subtitle="Students see your name, industry and description next to your opportunities." />
    <form className="form" style={{ maxWidth: 'none' }} onSubmit={e => { e.preventDefault(); void save() }}>
      <div className="formgrid">
        {[['name', 'Company name'], ['website', 'Website'], ['industry', 'Industry'], ['location', 'Location']].map(([k, l]) => <div key={k}><label htmlFor={`c-${k}`}>{l}</label><input id={`c-${k}`} value={f[k] ?? ''} onChange={e => setF({ ...f, [k]: e.target.value })} /></div>)}
        <div className="span2"><label htmlFor="c-desc">Description</label><textarea id="c-desc" value={f.description ?? ''} onChange={e => setF({ ...f, description: e.target.value })} /></div>
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <button className="btn" disabled={busy || !id}>{busy ? 'Saving…' : 'Save'}</button>
    </form>
  </>
}
export default function Page() { return <RolePage roles={['company']}><CompanyProfile /></RolePage> }
