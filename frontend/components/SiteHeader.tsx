'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function SiteHeader() {
  const pathname = usePathname()
  const [signedIn, setSignedIn] = useState(false)
  const [ready, setReady] = useState(false)
  const inDashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/')

  useEffect(() => {
    const client = supabase()
    client.auth.getSession().then(({ data }) => {
      setSignedIn(Boolean(data.session))
      setReady(true)
    })
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session))
      setReady(true)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  return (
    <header className={`top ${inDashboard ? 'top-dashboard' : ''}`}>
      <Link href={signedIn ? '/dashboard' : '/'} className="brand" aria-label="CareerAI home">
        <span className="brandmark">C</span> Career<span className="brandai">AI</span>
      </Link>
      {inDashboard ? (
        <div className="workspace-label"><span className="workspace-dot" /> CareerAI Workspace <span className="workspace-divider">/</span> {pathname.split('/').filter(Boolean).slice(-1)[0]?.replace(/-/g, ' ') || 'Overview'}</div>
      ) : (
        <nav>
          <Link href="/">Home</Link>
          {!signedIn && <Link href="/register">Create account</Link>}
          {!signedIn && <Link href="/login">Sign in</Link>}
          {ready && <Link href={signedIn ? '/dashboard' : '/login'} className="navcta">{signedIn ? 'Go to dashboard ↗' : 'Open dashboard ↗'}</Link>}
        </nav>
      )}
    </header>
  )
}
