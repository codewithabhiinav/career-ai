'use client'
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="card" style={{ maxWidth: 560, margin: '40px auto' }}><h2>Something went wrong</h2><p className="muted">{error.message || 'An unexpected error occurred.'}</p><button className="btn" onClick={reset}>Try again</button></div>
}
