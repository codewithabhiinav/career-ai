'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FormEvent, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'

export default function Register() {
  const router = useRouter()
  const [role, setRole] = useState<'student' | 'company'>('student')
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', phone: '', college: '', website: '', description: '' })
  const [msg, setMsg] = useState<{ error: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false); const [done, setDone] = useState(false)
  const set = (k: keyof typeof f, v: string) => setF(x => ({ ...x, [k]: v }))

  async function submit(e: FormEvent) {
    e.preventDefault(); setMsg(null)
    if (f.password.length < 8) { setMsg({ error: true, text: 'Use a password of at least 8 characters.' }); return }
    if (f.password !== f.confirm) { setMsg({ error: true, text: 'The two passwords do not match.' }); return }
    setBusy(true)
    const { data, error } = await supabase().auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { full_name: f.name.trim(), phone: f.phone.trim(), role, college: f.college.trim(), website: f.website.trim(), description: f.description.trim() } } })
    setBusy(false)
    if (error) { setMsg({ error: true, text: error.message }); return }
    // Supabase returns a user with no identities when the email is already registered.
    if (data.user && data.user.identities?.length === 0) { setMsg({ error: true, text: 'An account with this email already exists. Try signing in.' }); return }
    if (data.session) { router.push('/dashboard'); router.refresh(); return }
    setDone(true)
  }

  if (done) return <div className="auth-layout"><section className="auth-card" style={{ gridColumn: '1 / -1', maxWidth: 560, margin: '0 auto' }}><div className="auth-icon">✓</div><h2>Check your email</h2>
    <p className="muted">We sent a confirmation link to <b>{f.email}</b>. Confirm your address, then sign in.</p><Link className="btn" href="/login">Go to sign in</Link></section></div>

  return <div className="auth-layout">
    <section className="auth-story"><span className="eyebrow">CREATE YOUR WORKSPACE</span><h1>Start your career <em>journey.</em></h1><p>Students build a profile and apply; companies publish roles and review applicants. Administrator accounts are created by the platform owner.</p></section>
    <section className="auth-card"><h2>Create an account</h2>
      {!isSupabaseConfigured && <div className="msg error-msg">Supabase is not configured — see <code>.env.local.example</code>.</div>}
      <div className="tabs" role="tablist"><button type="button" role="tab" aria-selected={role === 'student'} className={role === 'student' ? 'on' : ''} onClick={() => setRole('student')}>I am a student</button><button type="button" role="tab" aria-selected={role === 'company'} className={role === 'company' ? 'on' : ''} onClick={() => setRole('company')}>I am a company</button></div>
      <form className="form auth-form" onSubmit={submit}>
        <label htmlFor="r-name">{role === 'student' ? 'Full name' : 'Company name'}</label><input id="r-name" required value={f.name} onChange={e => set('name', e.target.value)} autoComplete={role === 'student' ? 'name' : 'organization'} />
        <label htmlFor="r-email">Email</label><input id="r-email" type="email" required value={f.email} onChange={e => set('email', e.target.value)} autoComplete="email" />
        <label htmlFor="r-pw">Password (min 8 characters)</label><input id="r-pw" type="password" minLength={8} required value={f.password} onChange={e => set('password', e.target.value)} autoComplete="new-password" />
        <label htmlFor="r-pw2">Confirm password</label><input id="r-pw2" type="password" minLength={8} required value={f.confirm} onChange={e => set('confirm', e.target.value)} autoComplete="new-password" />
        <label htmlFor="r-phone">Phone (optional)</label><input id="r-phone" value={f.phone} onChange={e => set('phone', e.target.value)} autoComplete="tel" />
        {role === 'student' ? <><label htmlFor="r-col">College / university</label><input id="r-col" value={f.college} onChange={e => set('college', e.target.value)} /></>
          : <><label htmlFor="r-web">Website</label><input id="r-web" value={f.website} onChange={e => set('website', e.target.value)} placeholder="https://" /><label htmlFor="r-desc">About the company</label><textarea id="r-desc" value={f.description} onChange={e => set('description', e.target.value)} /></>}
        {msg && <div className={'msg ' + (msg.error ? 'error-msg' : '')} role={msg.error ? 'alert' : 'status'}>{msg.text}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button></form>
      <p className="auth-foot">Already registered? <Link href="/login"><u>Sign in</u></Link></p></section>
  </div>
}
