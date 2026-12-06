import { createClient } from '@supabase/supabase-js'

/* The keys come from .env.local (never commit that file).
   The anon / publishable key is designed to be public. Never put the service_role key here. */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/* null when the keys are missing, so the site still runs without Supabase. */
export const supabase = url && key ? createClient(url, key) : null