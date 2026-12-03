import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { AppData, DayTask, Lang, ProblemReply, ProblemReport, Role, TaskStatus, TaskTemplate, TimetableSlot, WeekdayPlanItem } from './types'
import { createSeed } from './seed'
import { addDays, currentDayPart, uid, weekday } from './util'

const KEY = 'helper-app:data:v1'
const ROLE_KEY = 'helper-app:role'

function normalize(d: AppData): AppData {
  if (!Array.isArray(d.weekdayPlan)) d.weekdayPlan = []
  return d
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const d = JSON.parse(raw) as AppData
      if (d && d.version === 1) return normalize(d)
    }
  } catch {
    /* ignore corrupt storage */
  }
  const seed = createSeed()
  localStorage.setItem(KEY, JSON.stringify(seed))
  return seed
}

function deriveStatus(task: DayTask, tpl: TaskTemplate | undefined, reports: ProblemReport[]): TaskStatus {
  if (task.status === 'skipped') return 'skipped'
  const total = tpl?.steps.length ?? 0
  const done = task.stepsDone.filter((s) => tpl?.steps.some((st) => st.id === s)).length
  if (total > 0 && done >= total) return 'done'
  const open = reports.some((r) => r.dayTaskId === task.id && r.status === 'open')
  if (open) return 'problem'
  return done > 0 ? 'doing' : 'todo'
}

export type UndoSnapshot = {
  label: string
  reports: ProblemReport[]
  dayTasks: DayTask[]
}

interface Store {
  data: AppData
  role: Role | null
  setRole: (r: Role | null) => void
  employer: AppData['household']['members'][number]
  helper: AppData['household']['members'][number]
  tpl: (id: string) => TaskTemplate | undefined
  // templates
  saveTemplate: (t: TaskTemplate) => void
  newTemplate: () => string
  deleteTemplate: (id: string) => void
  // day plan
  tasksFor: (date: string) => DayTask[]
  addDayTask: (date: string, templateId: string, slotId?: string) => void
  updateDayTask: (id: string, patch: Partial<DayTask>) => void
  removeDayTask: (id: string) => void
  moveDayTask: (id: string, dir: -1 | 1) => void
  toggleStep: (dayTaskId: string, stepId: string) => void
  thank: (dayTaskId: string) => void
  thankAll: (date: string) => number
  /** Copy non-skipped tasks from one day onto another (skips templates already present). */
  copyDayPlan: (fromDate: string, toDate: string) => number
  findPrevWorkday: (fromDate: string) => string | null
  saveWeekdayPlanFrom: (date: string) => void
  applyWeekdayPlan: (date: string) => number
  clearWeekdayPlan: () => void
  // timetable
  isRestDay: (date: string) => boolean
  setRestDays: (days: number[]) => void
  slotsFor: (date: string) => TimetableSlot[]
  saveSlots: (date: string, slots: TimetableSlot[]) => void
  saveDefaultSlots: (slots: TimetableSlot[]) => void
  resetSlots: (date: string) => void
  // reports
  addReport: (r: Omit<ProblemReport, 'id' | 'createdAt' | 'status'>) => void
  replyReport: (id: string, reply: Omit<ProblemReply, 'createdAt'>) => UndoSnapshot | null
  undoSnapshot: (snap: UndoSnapshot) => void
  setReportStatus: (id: string, status: ProblemReport['status']) => void
  // members
  setLang: (memberId: string, lang: Lang) => void
  resetDemo: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(load)
  const [role, setRoleState] = useState<Role | null>(() => (sessionStorage.getItem(ROLE_KEY) as Role | null) ?? null)
  const skipWrite = useRef(false)

  // persist
  useEffect(() => {
    if (skipWrite.current) {
      skipWrite.current = false
      return
    }
    localStorage.setItem(KEY, JSON.stringify(data))
  }, [data])

  // live sync between tabs (e. and g. employer tab + helper tab side by side)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        skipWrite.current = true
        setData(normalize(JSON.parse(e.newValue)))
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setRole = useCallback((r: Role | null) => {
    if (r) sessionStorage.setItem(ROLE_KEY, r)
    else sessionStorage.removeItem(ROLE_KEY)
    setRoleState(r)
  }, [])

  const mutate = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(structuredClone(d))), [])

  /** Re-derive statuses of the given tasks after a change */
  const recompute = (d: AppData, ids?: string[]) => {
    d.dayTasks = d.dayTasks.map((t) => {
      if (ids && !ids.includes(t.id)) return t
      const s = deriveStatus(t, d.templates.find((x) => x.id === t.templateId), d.reports)
      const out = { ...t, status: s }
      if (s === 'done' && !t.doneSlot) out.doneSlot = currentDayPart()
      if (s !== 'done') delete out.doneSlot
      return out
    })
    return d
  }

  const isRest = (d: AppData, date: string) => d.household.restDays.includes(weekday(date))

  const store = useMemo<Store>(() => {
    const employer = data.household.members.find((m) => m.role === 'employer')!
    const helper = data.household.members.find((m) => m.role === 'helper')!
    return {
      data,
      role,
      setRole,
      employer,
      helper,
      tpl: (id) => data.templates.find((t) => t.id === id),
      saveTemplate: (t) =>
        mutate((d) => {
          const i = d.templates.findIndex((x) => x.id === t.id)
          if (i >= 0) d.templates[i] = t
          else d.templates.unshift(t)
          return recompute(d, d.dayTasks.filter((x) => x.templateId === t.id).map((x) => x.id))
        }),
      newTemplate: () => {
        const id = uid('tpl')
        mutate((d) => {
          d.templates.unshift({ id, icon: '🧹', title: { zh: '新事項' }, description: { zh: '' }, steps: [{ id: uid('st'), text: { zh: '' } }] })
          return d
        })
        return id
      },
      deleteTemplate: (id) =>
        mutate((d) => {
          d.templates = d.templates.filter((t) => t.id !== id)
          d.dayTasks = d.dayTasks.filter((t) => t.templateId !== id)
          d.weekdayPlan = (d.weekdayPlan ?? []).filter((w) => w.templateId !== id)
          return d
        }),
      tasksFor: (date) => data.dayTasks.filter((t) => t.date === date),
      addDayTask: (date, templateId, slotId) =>
        mutate((d) => {
          if (isRest(d, date)) return d
          d.dayTasks.push({ id: uid('dt'), date, templateId, slotId, status: 'todo', stepsDone: [] })
          return d
        }),
      updateDayTask: (id, patch) =>
        mutate((d) => {
          d.dayTasks = d.dayTasks.map((t) => (t.id === id ? { ...t, ...patch } : t))
          return patch.status ? d : recompute(d, [id])
        }),
      removeDayTask: (id) =>
        mutate((d) => {
          d.dayTasks = d.dayTasks.filter((t) => t.id !== id)
          return d
        }),
      moveDayTask: (id, dir) =>
        mutate((d) => {
          const task = d.dayTasks.find((t) => t.id === id)
          if (!task) return d
          const same = d.dayTasks.filter((t) => t.date === task.date)
          const idx = same.indexOf(task)
          const swap = same[idx + dir]
          if (!swap) return d
          const a = d.dayTasks.indexOf(task)
          const b = d.dayTasks.indexOf(swap)
          ;[d.dayTasks[a], d.dayTasks[b]] = [d.dayTasks[b], d.dayTasks[a]]
          return d
        }),
      toggleStep: (dayTaskId, stepId) =>
        mutate((d) => {
          d.dayTasks = d.dayTasks.map((t) => {
            if (t.id !== dayTaskId) return t
            const has = t.stepsDone.includes(stepId)
            return { ...t, status: t.status === 'skipped' ? 'todo' : t.status, stepsDone: has ? t.stepsDone.filter((s) => s !== stepId) : [...t.stepsDone, stepId] }
          })
          return recompute(d, [dayTaskId])
        }),
      thank: (dayTaskId) =>
        mutate((d) => {
          d.dayTasks = d.dayTasks.map((t) => (t.id === dayTaskId ? { ...t, thanked: true } : t))
          return d
        }),
      thankAll: (date) => {
        const n = data.dayTasks.filter((t) => t.date === date && t.status === 'done' && !t.thanked).length
        if (n === 0) return 0
        mutate((d) => {
          d.dayTasks = d.dayTasks.map((t) => (t.date === date && t.status === 'done' && !t.thanked ? { ...t, thanked: true } : t))
          return d
        })
        return n
      },
      findPrevWorkday: (fromDate) => {
        for (let i = 1; i <= 14; i++) {
          const d = addDays(fromDate, -i)
          if (isRest(data, d)) continue
          if (data.dayTasks.some((t) => t.date === d)) return d
        }
        return null
      },
      copyDayPlan: (fromDate, toDate) => {
        if (isRest(data, toDate)) return 0
        const existing = new Set(data.dayTasks.filter((t) => t.date === toDate).map((t) => t.templateId))
        const src = data.dayTasks.filter((t) => t.date === fromDate && t.status !== 'skipped' && !existing.has(t.templateId))
        // de-dupe source by templateId
        const seen = new Set<string>()
        const toAdd = src.filter((t) => {
          if (seen.has(t.templateId)) return false
          seen.add(t.templateId)
          return true
        })
        if (!toAdd.length) return 0
        mutate((d) => {
          if (isRest(d, toDate)) return d
          const have = new Set(d.dayTasks.filter((t) => t.date === toDate).map((t) => t.templateId))
          for (const t of toAdd) {
            if (have.has(t.templateId)) continue
            d.dayTasks.push({ id: uid('dt'), date: toDate, templateId: t.templateId, slotId: t.slotId, status: 'todo', stepsDone: [] })
            have.add(t.templateId)
          }
          return d
        })
        return toAdd.length
      },
      saveWeekdayPlanFrom: (date) =>
        mutate((d) => {
          const items: WeekdayPlanItem[] = d.dayTasks
            .filter((t) => t.date === date && t.status !== 'skipped')
            .map((t) => ({ templateId: t.templateId, slotId: t.slotId }))
          // de-dupe by templateId keeping first
          const seen = new Set<string>()
          d.weekdayPlan = items.filter((w) => {
            if (seen.has(w.templateId)) return false
            seen.add(w.templateId)
            return true
          })
          return d
        }),
      applyWeekdayPlan: (date) => {
        if (isRest(data, date)) return 0
        const plan = data.weekdayPlan ?? []
        const existing = new Set(data.dayTasks.filter((t) => t.date === date).map((t) => t.templateId))
        const toAdd = plan.filter((w) => data.templates.some((t) => t.id === w.templateId) && !existing.has(w.templateId))
        if (!toAdd.length) return 0
        mutate((d) => {
          if (isRest(d, date)) return d
          const have = new Set(d.dayTasks.filter((t) => t.date === date).map((t) => t.templateId))
          for (const w of toAdd) {
            if (have.has(w.templateId)) continue
            d.dayTasks.push({ id: uid('dt'), date, templateId: w.templateId, slotId: w.slotId, status: 'todo', stepsDone: [] })
            have.add(w.templateId)
          }
          return d
        })
        return toAdd.length
      },
      clearWeekdayPlan: () =>
        mutate((d) => {
          d.weekdayPlan = []
          return d
        }),
      isRestDay: (date) => isRest(data, date),
      setRestDays: (days) =>
        mutate((d) => {
          d.household.restDays = days
          return d
        }),
      slotsFor: (date) => data.slotsByDate[date] ?? data.defaultSlots,
      saveSlots: (date, slots) =>
        mutate((d) => {
          d.slotsByDate[date] = slots
          const ids = new Set(slots.map((s) => s.id))
          d.dayTasks = d.dayTasks.map((t) => (t.date === date && t.slotId && !ids.has(t.slotId) ? { ...t, slotId: undefined } : t))
          return d
        }),
      resetSlots: (date) =>
        mutate((d) => {
          delete d.slotsByDate[date]
          const ids = new Set(d.defaultSlots.map((s) => s.id))
          d.dayTasks = d.dayTasks.map((t) => (t.date === date && t.slotId && !ids.has(t.slotId) ? { ...t, slotId: undefined } : t))
          return d
        }),
      saveDefaultSlots: (slots) =>
        mutate((d) => {
          d.defaultSlots = slots
          return d
        }),
      addReport: (r) =>
        mutate((d) => {
          d.reports.unshift({ ...r, id: uid('rp'), createdAt: Date.now(), status: 'open' })
          return r.dayTaskId ? recompute(d, [r.dayTaskId]) : d
        }),
      replyReport: (id, reply) => {
        let snap: UndoSnapshot | null = null
        mutate((d) => {
          const rep = d.reports.find((r) => r.id === id)
          if (!rep) return d
          snap = {
            label: reply.quickKey === 'skip' ? '已跳過' : reply.quickKey === 'tomorrow' ? '已改聽日' : '已回覆',
            reports: structuredClone(d.reports),
            dayTasks: structuredClone(d.dayTasks),
          }
          rep.reply = { ...reply, createdAt: Date.now() }
          rep.status = 'replied'
          const task = rep.dayTaskId ? d.dayTasks.find((t) => t.id === rep.dayTaskId) : undefined
          if (task && reply.action === 'skip') task.status = 'skipped'
          if (task && reply.action === 'move') {
            let next = addDays(task.date, 1)
            while (isRest(d, next)) next = addDays(next, 1)
            task.date = next
            task.status = 'todo'
            task.stepsDone = []
          }
          return task && !reply.action ? recompute(d, [task.id]) : d
        })
        return snap
      },
      undoSnapshot: (snap) =>
        mutate((d) => {
          d.reports = structuredClone(snap.reports)
          d.dayTasks = structuredClone(snap.dayTasks)
          return d
        }),
      setReportStatus: (id, status) =>
        mutate((d) => {
          const rep = d.reports.find((r) => r.id === id)
          if (!rep) return d
          rep.status = status
          return rep.dayTaskId ? recompute(d, [rep.dayTaskId]) : d
        }),
      setLang: (memberId, lang) =>
        mutate((d) => {
          d.household.members = d.household.members.map((m) => (m.id === memberId ? { ...m, uiLang: lang } : m))
          return d
        }),
      resetDemo: () => setData(createSeed()),
    }
  }, [data, role, setRole, mutate])

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}
