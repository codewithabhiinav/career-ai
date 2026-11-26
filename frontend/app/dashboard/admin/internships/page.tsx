'use client'
import AdminCrud from '../../../../components/AdminCrud'
import RolePage from '../../../../components/RolePage'
const company = { table: 'companies', select: 'id,name', label: (r: any) => r.name }
export default function Page() {
  return <RolePage roles={['admin']}><AdminCrud table="internships" title="Internships" select="*,companies(name)"
    columns={[{ key: 'id', label: 'ID' }, { key: 'title', label: 'Title' }, { key: 'companies.name', label: 'Company' }, { key: 'location', label: 'Location' }, { key: 'deadline', label: 'Deadline' }, { key: 'minimum_cgpa', label: 'Min CGPA' }, { key: 'status', label: 'Status' }]}
    fields={[{ name: 'company_id', label: 'Company', type: 'lookup', lookup: company, required: true }, { name: 'title', label: 'Title', required: true }, { name: 'location', label: 'Location' }, { name: 'employment_type', label: 'Type' }, { name: 'salary_min', label: 'Salary / stipend min', type: 'number' }, { name: 'salary_max', label: 'Salary / stipend max', type: 'number' }, { name: 'minimum_cgpa', label: 'Minimum CGPA', type: 'number' }, { name: 'deadline', label: 'Deadline', type: 'date' }, { name: 'status', label: 'Status', type: 'select', options: ['draft', 'open', 'closed'], required: true }, { name: 'description', label: 'Description', type: 'textarea' }]} /></RolePage>
}
