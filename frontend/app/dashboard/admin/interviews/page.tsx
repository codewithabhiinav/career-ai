'use client'
import AdminCrud from '../../../../components/AdminCrud'
import RolePage from '../../../../components/RolePage'
import { StatusPill } from '../../../../components/ui'
import { fmtDateTime } from '../../../../lib/format'
export default function Page() {
  return <RolePage roles={['admin']}><AdminCrud table="interviews" title="Interviews" subtitle="Companies schedule interviews from their Applicants page." allowCreate={false} orderBy="scheduled_at"
    select="*,companies(name),students(profiles(full_name))"
    columns={[{ key: 'id', label: 'ID' }, { key: 'c', label: 'Company', render: r => r.companies?.name }, { key: 's', label: 'Student', render: r => r.students?.profiles?.full_name }, { key: 'scheduled_at', label: 'When', render: r => fmtDateTime(r.scheduled_at) }, { key: 'mode', label: 'Mode' }, { key: 'status', label: 'Status', render: r => <StatusPill value={r.status} /> }]}
    fields={[{ name: 'scheduled_at', label: 'Date & time', type: 'datetime', required: true }, { name: 'mode', label: 'Mode', type: 'select', options: ['Online', 'On-site', 'Phone'] }, { name: 'meeting_url', label: 'Meeting link' }, { name: 'status', label: 'Status', type: 'select', options: ['scheduled', 'completed', 'cancelled'], required: true }, { name: 'notes', label: 'Notes', type: 'textarea' }]} /></RolePage>
}
