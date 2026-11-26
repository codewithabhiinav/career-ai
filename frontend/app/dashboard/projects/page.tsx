'use client'
import CrudList from '../../../components/CrudList'
import RolePage from '../../../components/RolePage'
export default function Projects() {
  return <RolePage roles={['student']}><CrudList table="projects" title="Projects" subtitle="Showcase what you have built." columns={[{ key: 'title', label: 'Title' }, { key: 'description', label: 'Description' }, { key: 'project_url', label: 'URL' }, { key: 'start_date', label: 'Start' }, { key: 'end_date', label: 'End' }]}
    fields={[{ name: 'title', label: 'Title', required: true }, { name: 'project_url', label: 'Project URL', type: 'url' }, { name: 'start_date', label: 'Start date', type: 'date' }, { name: 'end_date', label: 'End date', type: 'date' }, { name: 'description', label: 'Description', type: 'textarea' }]} /></RolePage>
}
