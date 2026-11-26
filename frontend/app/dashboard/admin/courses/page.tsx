'use client'
import AdminCrud from '../../../../components/AdminCrud'
import RolePage from '../../../../components/RolePage'
export default function Page() {
  return <RolePage roles={['admin']}><AdminCrud table="courses" title="Courses" orderBy="title"
    columns={[{ key: 'id', label: 'ID' }, { key: 'title', label: 'Title' }, { key: 'provider', label: 'Provider' }, { key: 'level', label: 'Level' }, { key: 'url', label: 'URL' }]}
    fields={[{ name: 'title', label: 'Title', required: true }, { name: 'provider', label: 'Provider' }, { name: 'level', label: 'Level', type: 'select', options: ['Beginner', 'Intermediate', 'Advanced'] }, { name: 'url', label: 'URL' }, { name: 'description', label: 'Description', type: 'textarea' }]} /></RolePage>
}
