'use client'
import AdminCrud from '../../../../components/AdminCrud'
import RolePage from '../../../../components/RolePage'
import { StatusPill } from '../../../../components/ui'
import { fmtDate } from '../../../../lib/format'
export default function Page() {
  return <RolePage roles={['admin']}><AdminCrud table="applications" title="Applications" subtitle="Admins can correct statuses; owners and targets are fixed after creation." orderBy="applied_at" allowCreate={false}
    select="*,students(profiles(full_name)),jobs(title),internships(title)"
    columns={[{ key: 'id', label: 'ID' }, { key: 'students.profiles.full_name', label: 'Student', render: r => r.students?.profiles?.full_name }, { key: 'opp', label: 'Opportunity', render: r => r.jobs?.title || r.internships?.title }, { key: 'status', label: 'Status', render: r => <StatusPill value={r.status} /> }, { key: 'applied_at', label: 'Applied', render: r => fmtDate(r.applied_at) }]}
    fields={[{ name: 'status', label: 'Status', type: 'select', options: ['applied', 'shortlisted', 'interview', 'selected', 'rejected', 'withdrawn'], required: true }, { name: 'cover_note', label: 'Cover note', type: 'textarea' }]} /></RolePage>
}
