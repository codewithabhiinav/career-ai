'use client'
import AdminCrud from '../../../../components/AdminCrud'
import RolePage from '../../../../components/RolePage'
export default function Page() {
  return <RolePage roles={['admin']}><AdminCrud table="students" title="Students" subtitle="Students register themselves; admins can correct academic details." allowCreate={false}
    select="*,profiles(full_name,email)" columns={[{ key: 'id', label: 'ID' }, { key: 'profiles.full_name', label: 'Name' }, { key: 'profiles.email', label: 'Email' }, { key: 'college', label: 'College' }, { key: 'degree', label: 'Degree' }, { key: 'branch', label: 'Branch' }, { key: 'graduation_year', label: 'Grad. year' }, { key: 'cgpa', label: 'CGPA' }]}
    fields={[{ name: 'college', label: 'College' }, { name: 'degree', label: 'Degree' }, { name: 'branch', label: 'Branch' }, { name: 'graduation_year', label: 'Graduation year', type: 'number' }, { name: 'cgpa', label: 'CGPA', type: 'number' }, { name: 'bio', label: 'Bio', type: 'textarea' }]} /></RolePage>
}
