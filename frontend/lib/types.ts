export type Role = 'student' | 'company' | 'admin'
export type OpportunityKind = 'jobs' | 'internships'
export type ApplicationStatus = 'applied' | 'shortlisted' | 'interview' | 'selected' | 'rejected' | 'withdrawn'

export type Profile = { id: string; role: Role; full_name: string; email: string; phone?: string | null }
export type Skill = { id: number; name: string; category?: string | null }
export type SkillRequirement = { required_level: number | null; skills: Skill | null }

export type Opportunity = {
  id: number
  company_id: number
  title: string
  description: string | null
  location: string | null
  employment_type: string | null
  salary_min: number | null
  salary_max: number | null
  minimum_cgpa: number | null
  deadline: string | null
  status: 'draft' | 'open' | 'closed'
  created_at: string
}

export const APPLICATION_STATUSES: ApplicationStatus[] = ['applied', 'shortlisted', 'interview', 'selected', 'rejected', 'withdrawn']
