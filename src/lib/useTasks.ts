import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { notify, track } from './toast'
import { useAuth } from './authContext'
import { dayKey } from './focusLog'

export type Task = { id: string; title: string; day: string; done: boolean; deadline: string | null }
export const MAX_TASKS_PER_DAY = 3

/* Today's and yesterday's tasks. A calm plan: at most 3 main tasks a day. */
export function useTasks() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const now = new Date()
  const today = dayKey(now)
  const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let cancelled = false
    async function load() {
      const { data, error: e } = await client
        .from('tasks')
        .select('id,title,day,done,deadline')
        .gte('day', yesterday)
        .order('created_at', { ascending: true })
      if (cancelled) return
      if (e) setError(e.message)
      else {
        setTasks(data as Task[])
        setError(null)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [user, tick, yesterday])

  const refresh = useCallback(() => setTick((n) => n + 1), [])

  /* deadline is "HH:MM" on the same day. */
  async function add(title: string, deadline?: string): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    const { error: e } = await supabase.from('tasks').insert({ title: title.trim().slice(0, 120), day: today, deadline: deadline ?? null })
    if (e) return e.message
    refresh()
    return null
  }

  async function toggle(task: Task): Promise<void> {
    if (!supabase) return
    setTasks((old) => old?.map((x) => (x.id === task.id ? { ...x, done: !x.done } : x)) ?? old)
    await supabase.from('tasks').update({ done: !task.done }).eq('id', task.id)
  }

  /* A task that did not get done today can move to tomorrow, and get a new deadline there. */
  async function moveTomorrow(task: Task): Promise<void> {
    if (!supabase) return
    const tomorrow = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
    await supabase.from('tasks').update({ day: tomorrow, deadline: null, done: false }).eq('id', task.id)
    refresh()
  }

  async function remove(task: Task): Promise<void> {
    if (!supabase) return
    await supabase.from('tasks').delete().eq('id', task.id)
    refresh()
  }

  return { today: tasks?.filter((x) => x.day === today) ?? null, yesterday: tasks?.filter((x) => x.day === yesterday) ?? null, error,
    add: (title: string, deadline?: string) => track(add(title, deadline), 'taskAdded'),
    toggle: async (task: Task) => {
      await toggle(task)
      if (!task.done) notify('ok', 'taskDone')
    },
    remove: async (task: Task) => {
      await remove(task)
      notify('ok', 'taskDeleted')
    },
    moveTomorrow: async (task: Task) => {
      await moveTomorrow(task)
      notify('ok', 'taskMoved')
    },
  }
}