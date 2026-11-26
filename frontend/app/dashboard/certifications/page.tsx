'use client'
import CrudList from '../../../components/CrudList'
import RolePage from '../../../components/RolePage'
export default function Certifications() {
  return <RolePage roles={['student']}><CrudList table="certifications" title="Certifications" subtitle="Courses and credentials you have earned." columns={[{ key: 'name', label: 'Name' }, { key: 'issuer', label: 'Issuer' }, { key: 'issue_date', label: 'Issued' }, { key: 'credential_url', label: 'Credential URL' }]}
    fields={[{ name: 'name', label: 'Name', required: true }, { name: 'issuer', label: 'Issuer' }, { name: 'issue_date', label: 'Issue date', type: 'date' }, { name: 'credential_url', label: 'Credential URL', type: 'url' }]} /></RolePage>
}
