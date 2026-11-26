'use client'
import AdminCrud from '../../../../components/AdminCrud'
import RolePage from '../../../../components/RolePage'
export default function Page() {
  return <RolePage roles={['admin']}><AdminCrud table="career_paths" title="Career paths" subtitle="Required skills for each path are linked in the career_skills table (see database/03_seed.sql)." orderBy="name"
    columns={[{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'description', label: 'Description' }]}
    fields={[{ name: 'name', label: 'Name', required: true }, { name: 'description', label: 'Description', type: 'textarea' }]} /></RolePage>
}
