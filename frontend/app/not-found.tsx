import Link from 'next/link'
export default function NotFound() {
  return <div className="card" style={{ maxWidth: 560, margin: '40px auto' }}><h2>Page not found</h2><p className="muted">The page you are looking for does not exist.</p><Link className="btn" href="/dashboard">Go to dashboard</Link></div>
}
