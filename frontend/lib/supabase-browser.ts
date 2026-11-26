// Kept for backwards compatibility: older files imported createClient from here.
import { supabase } from './supabase'
export function createClient() { return supabase() }
