'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { currentProfile } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import type { Profile, Role } from '../lib/types'
import { Loading, Notice } from './ui'

/** Redirects to /login when signed out, and to /dashboard when the role is not allowed. Renders children with the profile. */
export default function RequireAuth({ roles, children }: { roles?: Role[]; children: (profile: Profile) => React.ReactNode }) {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [problem, setProblem] = useState('')
  const key = roles?.join(',') ?? ''

  useEffect(() => {
    let live = true
    ;(async () => {
      if (!isSupabaseConfigured) { setProblem('Supabase is not configured. Copy frontend/.env.local.example to frontend/.env.local, add your project URL and anon key, then restart the dev server.'); return }
      const p = await currentProfile()
      if (!live) return
      if (!p) { router.replace('/login'); return }
      if (key && !key.split(',').includes(p.role)) { router.replace('/dashboard'); return }
      setProfile(p)
    })().catch(e => live && setProblem(e instanceof Error ? e.message : 'Could not load your account.'))
    return () => { live = false }
  }, [router, key])

  if (problem) return <Notice tone="error">{problem}</Notice>
  if (!profile) return <Loading />
  return <>{children(profile)}</>
}
