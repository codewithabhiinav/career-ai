import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** False until frontend/.env.local contains the Supabase URL and anon/publishable key. */
export const isSupabaseConfigured = Boolean(url && anon)

let client: SupabaseClient | null = null

/** One shared browser client (creating a new client per call, as before, is wasteful). */
export function supabase(): SupabaseClient {
  if (!client) client = createBrowserClient(url || 'http://localhost:54321', anon || 'missing-anon-key')
  return client
}
