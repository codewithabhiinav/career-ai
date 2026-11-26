'use client'
import AdminCrud from '../../../../components/AdminCrud'
import RolePage from '../../../../components/RolePage'
export default function Page() {
  return <RolePage roles={['admin']}><AdminCrud table="skills" title="Skills" subtitle="The shared catalogue students and companies pick from." orderBy="name"
    columns={[{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'category', label: 'Category' }]}
    fields={[{ name: 'name', label: 'Name', required: true }, { name: 'category', label: 'Category' }]} /></RolePage>
}
