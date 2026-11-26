'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FormEvent, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'

type Mode = 'password' | 'otp'

export default function Login() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('password')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [otp, setOtp] = useState('')
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [isError, setIsError] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => { supabase().auth.getSession().then(({ data }) => { if (data.session) router.replace('/dashboard') }) }, [router])
  useEffect(() => { if (cooldown <= 0) return; const t = setTimeout(() => setCooldown(c => c - 1), 1000); return () => clearTimeout(t) }, [cooldown])

  const say = (text: string, err = false) => { setMessage(text); setIsError(err) }
  const friendly = (m: string) => /invalid login/i.test(m) ? 'Incorrect email or password.' : /signups not allowed|user not found/i.test(m) ? 'No account exists for that email. Create one first.' : /rate limit|too many/i.test(m) ? 'Too many attempts. Please wait a minute and try again.' : m

  async function signInPassword(e: FormEvent) {
    e.preventDefault(); setBusy(true); say('')
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) { say(friendly(error.message), true); return }
    router.push('/dashboard'); router.refresh()
  }
  async function sendCode(e?: FormEvent) {
    e?.preventDefault(); setBusy(true); say('')
    const { error } = await supabase().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } })
    setBusy(false)
    if (error) { say(friendly(error.message), true); return }
    setStep('code'); setCooldown(30); say('A one-time code has been sent to your email. Check your inbox and spam folder.')
  }
  async function verify(e: FormEvent) {
    e.preventDefault(); setBusy(true); say('')
    const { error } = await supabase().auth.verifyOtp({ email: email.trim(), token: otp.trim(), type: 'email' })
    setBusy(false)
    if (error) { say(friendly(error.message), true); return }
    router.push('/dashboard'); router.refresh()
  }

  return <div className="auth-layout">
    <section className="auth-story"><span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h1>Build a career that moves <em>you forward.</em></h1>
      <p>One secure sign-in for your career profile, opportunities, applications and AI-powered career tools.</p>
      <div className="auth-points"><span>✓ Password or one-time email code</span><span>✓ Career and placement workspace</span><span>✓ Student, company and admin roles</span></div></section>
    <section className="auth-card"><div className="auth-icon">✦</div>
      <h2>{step === 'code' ? 'Check your email' : 'Welcome back'}</h2>
      <p className="muted">{step === 'code' ? `Enter the verification code sent to ${email}.` : 'Sign in to your CareerAI workspace.'}</p>
      {!isSupabaseConfigured && <div className="msg error-msg">Supabase is not configured. Copy <code>.env.local.example</code> to <code>.env.local</code>, fill in your project URL and anon key, and restart the server.</div>}
      {step === 'email' && <div className="tabs" role="tablist"><button role="tab" aria-selected={mode === 'password'} className={mode === 'password' ? 'on' : ''} onClick={() => { setMode('password'); say('') }}>Password</button><button role="tab" aria-selected={mode === 'otp'} className={mode === 'otp' ? 'on' : ''} onClick={() => { setMode('otp'); say('') }}>Email code</button></div>}
      {step === 'email' && mode === 'password' && <form className="form auth-form" onSubmit={signInPassword}>
        <label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
        <label htmlFor="pw">Password</label><input id="pw" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
        {message && <div className={'msg ' + (isError ? 'error-msg' : '')} role={isError ? 'alert' : 'status'}>{message}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in →'}</button></form>}
      {step === 'email' && mode === 'otp' && <form className="form auth-form" onSubmit={sendCode}>
        <label htmlFor="email2">Email address</label><input id="email2" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
        {message && <div className={'msg ' + (isError ? 'error-msg' : '')} role={isError ? 'alert' : 'status'}>{message}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Sending code…' : 'Send me a login code →'}</button></form>}
      {step === 'code' && <form className="form auth-form" onSubmit={verify}>
        <label htmlFor="otp">One-time verification code</label>
        <input id="otp" className="otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="000000" required value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 8))} />
        {message && <div className={'msg ' + (isError ? 'error-msg' : '')} role={isError ? 'alert' : 'status'}>{message}</div>}
        <button className="btn" disabled={busy || otp.length < 6}>{busy ? 'Verifying…' : 'Verify & sign in →'}</button>
        <button type="button" className="btn secondary" onClick={() => { setStep('email'); setOtp(''); say('') }}>Use another email</button>
        <button type="button" className="text-button" disabled={busy || cooldown > 0} onClick={() => sendCode()}>{cooldown > 0 ? `Send a new code (${cooldown}s)` : 'Send a new code'}</button></form>}
      <p className="auth-foot">New to CareerAI? <Link href="/register"><u>Create an account</u></Link></p>
      <p className="small muted">Email codes need the Supabase email template to include <code>{'{{ .Token }}'}</code> (see README).</p></section>
  </div>
}
