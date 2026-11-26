'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import type { Role } from '../lib/types'

const NAV: Record<Role, { href: string; label: string; group?: string }[]> = {
  student: [
    { href: '/dashboard', label: 'Overview' },
    { href: '/dashboard/ai', label: 'Career Toolkit' },
    { href: '/dashboard/profile', label: 'Profile', group: 'My profile' },
    { href: '/dashboard/education', label: 'Education' },
    { href: '/dashboard/skills', label: 'Skills' },
    { href: '/dashboard/projects', label: 'Projects' },
    { href: '/dashboard/certifications', label: 'Certifications' },
    { href: '/dashboard/resumes', label: 'Resumes' },
    { href: '/dashboard/jobs', label: 'Jobs', group: 'Opportunities' },
    { href: '/dashboard/internships', label: 'Internships' },
    { href: '/dashboard/applications', label: 'Applications' },
    { href: '/dashboard/interviews', label: 'Interviews' },
    { href: '/dashboard/courses', label: 'Courses', group: 'Learning' },
    { href: '/dashboard/careers', label: 'Career Paths' },
  ],
  company: [
    { href: '/dashboard', label: 'Overview' },
    { href: '/dashboard/company', label: 'Company Profile' },
    { href: '/dashboard/company/jobs', label: 'Manage Jobs', group: 'Hiring' },
    { href: '/dashboard/company/internships', label: 'Manage Internships' },
    { href: '/dashboard/company/applicants', label: 'Applicants' },
    { href: '/dashboard/company/interviews', label: 'Interviews' },
    { href: '/dashboard/ai', label: 'Career Toolkit', group: 'Tools' },
  ],
  admin: [
    { href: '/dashboard', label: 'Overview' },
    { href: '/dashboard/admin/reports', label: 'Reports' },
    { href: '/dashboard/admin/students', label: 'Students', group: 'Manage' },
    { href: '/dashboard/admin/companies', label: 'Companies' },
    { href: '/dashboard/admin/jobs', label: 'Jobs' },
    { href: '/dashboard/admin/internships', label: 'Internships' },
    { href: '/dashboard/admin/applications', label: 'Applications' },
    { href: '/dashboard/admin/interviews', label: 'Interviews' },
    { href: '/dashboard/admin/skills', label: 'Skills', group: 'Catalogue' },
    { href: '/dashboard/admin/courses', label: 'Courses' },
    { href: '/dashboard/admin/careers', label: 'Career Paths' },
    { href: '/dashboard/ai', label: 'Career Toolkit', group: 'Tools' },
  ],
}

export default function DashboardShell({ children, role, name }: { children: React.ReactNode; role: Role; name?: string }) {
  const router = useRouter()
  const path = usePathname()
  const items = NAV[role] ?? []
  // Longest matching href wins so "/dashboard/company/jobs" does not also highlight "/dashboard/company".
  const active = items.filter(i => path === i.href || path.startsWith(i.href + '/')).sort((a, b) => b.href.length - a.href.length)[0]?.href

  async function signOut() { await supabase().auth.signOut(); router.push('/login'); router.refresh() }

  return <div className="layout">
    <aside className="side" aria-label="Dashboard navigation">
      <h3>CareerAI</h3>
      <small>{role.toUpperCase()}{name ? ` · ${name}` : ''}</small>
      <hr />
      {items.map(i => <span key={i.href} style={{ display: 'contents' }}>
        {i.group && <small className="navgroup">{i.group}</small>}
        <Link href={i.href} aria-current={active === i.href ? 'page' : undefined} className={active === i.href ? 'navactive' : ''}>{i.label}</Link>
      </span>)}
      <button className="btn danger" type="button" onClick={signOut}>Log out</button>
    </aside>
    <section className="content">{children}</section>
  </div>
}
