import { createClient } from '@supabase/supabase-js'

/* The keys come from .env.local (never commit that file).
   Use the PUBLISHABLE key here (starts with sb_publishable_). Never the secret or service_role key. */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/* A plain-English reason when the keys are wrong, or null when they look fine. */
export const configProblem: string | null =
  !url || !key
    ? 'The Supabase keys are missing. Add them to .env.local and restart npm run dev.'
    : key.startsWith('sb_secret_')
      ? 'The key in .env.local is the SECRET key. Replace it with the publishable key (starts with sb_publishable_), save, and restart npm run dev.'
      : null

/* null when something is wrong, so the site still runs without Supabase. */
export const supabase = configProblem ? null : createClient(url as string, key as string)