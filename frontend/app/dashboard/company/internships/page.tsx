'use client'
import CompanyOpportunityCrud from '../../../../components/CompanyOpportunityCrud'
import RolePage from '../../../../components/RolePage'
export default function Page() { return <RolePage roles={['company']}><CompanyOpportunityCrud kind="internships" /></RolePage> }
