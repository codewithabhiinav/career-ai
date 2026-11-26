'use client'
import AdminCrud from '../../../../components/AdminCrud'
import RolePage from '../../../../components/RolePage'
export default function Page() {
  return <RolePage roles={['admin']}><AdminCrud table="companies" title="Companies" subtitle="Companies register themselves; admins can correct their details." allowCreate={false}
    select="*,profiles(email)" columns={[{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'profiles.email', label: 'Email' }, { key: 'industry', label: 'Industry' }, { key: 'location', label: 'Location' }, { key: 'website', label: 'Website' }]}
    fields={[{ name: 'name', label: 'Name', required: true }, { name: 'website', label: 'Website' }, { name: 'industry', label: 'Industry' }, { name: 'location', label: 'Location' }, { name: 'description', label: 'Description', type: 'textarea' }]} /></RolePage>
}
