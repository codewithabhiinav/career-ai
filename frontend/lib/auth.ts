import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Profile } from './types'

export async function currentUser(): Promise<User | null> {
  const { data } = await supabase().auth.getUser()
  return data.user
}

export async function currentProfile(): Promise<Profile | null> {
  const user = await currentUser()
  if (!user) return null
  const { data } = await supabase().from('profiles').select('id,role,full_name,email,phone').eq('id', user.id).maybeSingle()
  return (data as Profile | null) ?? null
}

/** students.id of the signed-in student (or null). */
export async function getStudentId(): Promise<number | null> {
  const user = await currentUser()
  if (!user) return null
  const { data } = await supabase().from('students').select('id').eq('profile_id', user.id).maybeSingle()
  return data?.id ?? null
}

/** companies.id of the signed-in company (or null). */
export async function getCompanyId(): Promise<number | null> {
  const user = await currentUser()
  if (!user) return null
  const { data } = await supabase().from('companies').select('id').eq('profile_id', user.id).maybeSingle()
  return data?.id ?? null
}
