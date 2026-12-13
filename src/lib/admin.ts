import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'

export type UsageRow = { day: string; bucket: string; calls: number; students: number }
export type AdminReport = { id: string; created_at: string; reason: string; note: string; status: string; group_id: string; group_name: string; target_name: string; is_file: boolean }
export type Overview = { students: number; groups: number; group_files: number; open_reports: number }

/* undefined = checking, false = not the owner, true = owner */
export function useIsAdmin(): boolean | undefined {
  const { user } = useAuth()
  const [ok, setOk] = useState<boolean | undefined>(undefined)
  useEffect(() => {
    if (!supabase || !user) return
    let off = false
    void supabase.rpc('is_admin').then(({ data, error }) => {
      if (!off) setOk(error ? false : data === true)
    })
    return () => {
      off = true
    }
  }, [user])
  return ok
}

export async function loadAdmin(days: number): Promise<{ usage: UsageRow[]; reports: AdminReport[]; overview: Overview | null } | null> {
  if (!supabase) return null
  const [u, r, o] = await Promise.all([supabase.rpc('admin_usage', { days }), supabase.rpc('admin_reports'), supabase.rpc('admin_overview')])
  if (u.error || r.error) return null
  const n = (v: unknown): number => Number(v) || 0
  return {
    usage: ((u.data ?? []) as UsageRow[]).map((x) => ({ ...x, calls: n(x.calls), students: n(x.students) })),
    reports: (r.data ?? []) as AdminReport[],
    overview: o.error || !o.data?.[0] ? null : { students: n(o.data[0].students), groups: n(o.data[0].groups), group_files: n(o.data[0].group_files), open_reports: n(o.data[0].open_reports) },
  }
}

export async function resolveReport(id: string): Promise<boolean> {
  if (!supabase) return false
  const { error } = await supabase.rpc('admin_resolve_report', { rid: id })
  return !error
}