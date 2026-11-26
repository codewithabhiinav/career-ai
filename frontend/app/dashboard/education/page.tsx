'use client'
import CrudList from '../../../components/CrudList'
import RolePage from '../../../components/RolePage'
export default function Education() {
  return <RolePage roles={['student']}><CrudList table="education" title="Education" subtitle="Schools, colleges and degrees." columns={[{ key: 'institution', label: 'Institution' }, { key: 'degree', label: 'Degree' }, { key: 'field_of_study', label: 'Field' }, { key: 'start_year', label: 'Start' }, { key: 'end_year', label: 'End' }, { key: 'grade', label: 'Grade' }]}
    fields={[{ name: 'institution', label: 'Institution', required: true }, { name: 'degree', label: 'Degree' }, { name: 'field_of_study', label: 'Field of study' }, { name: 'start_year', label: 'Start year', type: 'number' }, { name: 'end_year', label: 'End year', type: 'number' }, { name: 'grade', label: 'Grade / CGPA' }]} /></RolePage>
}
