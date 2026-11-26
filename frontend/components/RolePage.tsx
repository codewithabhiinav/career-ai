'use client'
import type { ReactNode } from 'react'
import type { Profile, Role } from '../lib/types'
import RequireAuth from './RequireAuth'
import DashboardShell from './DashboardShell'

/** Auth guard + sidebar shell. `roles` limits access; omit it to allow any signed-in user. */
export default function RolePage({ roles, children }: { roles?: Role[]; children: ReactNode | ((profile: Profile) => ReactNode) }) {
  return <RequireAuth roles={roles}>{profile => <DashboardShell role={profile.role} name={profile.full_name}>{typeof children === 'function' ? children(profile) : children}</DashboardShell>}</RequireAuth>
}
