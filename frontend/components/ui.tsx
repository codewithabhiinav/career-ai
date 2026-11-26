import Link from 'next/link'
import type { ReactNode } from 'react'

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: string; actions?: ReactNode }) {
  return <div className="dashboardhead pagehead">
    <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    {actions && <div className="actions" style={{ marginTop: 0 }}>{actions}</div>}
  </div>
}

const TONES: Record<string, string> = {
  applied: 'blue', shortlisted: 'amber', interview: 'violet', selected: 'green', rejected: 'red', withdrawn: 'grey',
  open: 'green', draft: 'grey', closed: 'red', scheduled: 'blue', completed: 'green', cancelled: 'red',
}
export function StatusPill({ value }: { value?: string | null }) {
  if (!value) return <span className="pill">—</span>
  return <span className={`pill tone-${TONES[value] || 'blue'}`}>{value}</span>
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success'; children: ReactNode }) {
  if (!children) return null
  return <div className={`msg ${tone === 'error' ? 'error-msg' : tone === 'success' ? 'success-msg' : ''}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="card empty"><h3>{title}</h3>{children && <p className="muted">{children}</p>}</div>
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="loading" role="status"><span className="spinner" aria-hidden />{label}</div>
}

export function Stat({ label, value, hint, href }: { label: string; value: ReactNode; hint?: string; href?: string }) {
  const body = <><div className="muted statlabel">{label}</div><div className="stat">{value}</div>{hint && <div className="muted small">{hint}</div>}</>
  return href ? <Link className="card statcard" href={href}>{body}</Link> : <div className="card statcard">{body}</div>
}

export function Meter({ value, label }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return <div className="meter" aria-label={label || `${v}%`}><div className="meterbar"><span style={{ width: `${v}%` }} /></div>{label !== '' && <b>{label ?? `${v}%`}</b>}</div>
}
