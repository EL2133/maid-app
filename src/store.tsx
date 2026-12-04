import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ApiError, apiGetHousehold, apiPutHousehold, apiResetHousehold } from './api'
import { isHelperAccount } from './auth'
import { useAuth } from './AuthProvider'
import { createSeed } from './seed'
import type { AppData, DayTask, Lang, ProblemReply, ProblemReport, Role, TaskStatus, TaskTemplate, TimetableSlot, WeekdayPlanItem } from './types'
import { addDays, currentDayPart, uid, weekday } from './util'

const CACHE_KEY = 'helper-app:data-cache:v1'
const ROLE_KEY = 'helper-app:role'

export type SyncStatus = 'idle' | 'loading' | 'online' | 'offline' | 'error'

function normalize(d: AppData): AppData {
  if (!Array.isArray(d.weekdayPlan)) d.weekdayPlan = []
  return d
}

export const EMPTY_DATA: AppData = {
  version: 1,
  household: {
    name: '',
    restDays: [0],
    members: [
      { id: 'm_ethan', role: 'employer', name: '僱主', avatar: '👨🏻', uiLang: 'zh' },
      { id: 'm_maria', role: 'helper', name: 'Maria', avatar: '👩🏽', uiLang: 'zh' },
    ],
  },
  templates: [],
  dayTasks: [],
  defaultSlots: [],
  slotsByDate: {},
  reports: [],
  weekdayPlan: [],
}

function cacheKey(accountId: string) {
  return `${CACHE_KEY}:${accountId}`
}

function readCache(accountId: string): { data: AppData; updatedAt: number } | null {
  try {
    const raw = localStorage.getItem(cacheKey(accountId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as { data: AppData; updatedAt: number }
    if (parsed?.data?.version === 1) return { data: normalize(parsed.data), updatedAt: parsed.updatedAt }
  } catch {
    /* ignore */
  }
  return null
}

function writeCache(accountId: string, data: AppData, updatedAt: number) {
  localStorage.setItem(cacheKey(accountId), JSON.stringify({ data, updatedAt }))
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
  syncStatus: SyncStatus
  syncError: string | null
  retrySync: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const { account, token, invalidateSession } = useAuth()
  const [data, setData] = useState<AppData>(EMPTY_DATA)
  const [role, setRoleState] = useState<Role | null>(() => (sessionStorage.getItem(ROLE_KEY) as Role | null) ?? null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')
  const [syncError, setSyncError] = useState<string | null>(null)
  const updatedAtRef = useRef(0)
  const dataRef = useRef(data)
  dataRef.current = data
  const tokenRef = useRef(token)
  tokenRef.current = token
  const accountRef = useRef(account)
  accountRef.current = account
  const savingRef = useRef(false)
  const pendingRef = useRef(false)
  const dirtyRef = useRef(false)
  const saveTimer = useRef<number>(0)
  const applyingRemote = useRef(false)

  const flushSave = useCallback(async () => {
    const t = tokenRef.current
    const acc = accountRef.current
    if (!t || !acc) return
    pendingRef.current = false
    savingRef.current = true
    const snapshot = dataRef.current
    const base = updatedAtRef.current
    try {
      const res = await apiPutHousehold(t, snapshot, base)
      updatedAtRef.current = res.updatedAt
      dirtyRef.current = false
      const next = normalize(res.data)
      // Apply server-enriched translations only if local data was not edited during the save.
      if (dataRef.current === snapshot) {
        applyingRemote.current = true
        dataRef.current = next
        setData(next)
        writeCache(acc.id, next, res.updatedAt)
      } else {
        writeCache(acc.id, dataRef.current, res.updatedAt)
      }
      setSyncStatus('online')
      setSyncError(null)
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        invalidateSession('登入已過期，請重新登入')
      } else if (e instanceof ApiError && e.status === 409 && e.data) {
        dirtyRef.current = false
        applyingRemote.current = true
        const next = normalize(e.data as AppData)
        updatedAtRef.current = e.updatedAt ?? updatedAtRef.current
        dataRef.current = next
        setData(next)
        writeCache(acc.id, next, updatedAtRef.current)
        setSyncStatus('online')
        setSyncError('已有其他裝置嘅新改動，已重新載入。請再試一次剛才嘅操作。')
      } else {
        dirtyRef.current = true
        pendingRef.current = true
        setSyncStatus('offline')
        setSyncError(e instanceof ApiError ? e.message : '儲存失敗，請檢查網絡後再試')
      }
    } finally {
      savingRef.current = false
    }
  }, [invalidateSession])

  const scheduleSave = useCallback(() => {
    if (!tokenRef.current) return
    dirtyRef.current = true
    pendingRef.current = true
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => { void flushSave() }, 280)
  }, [flushSave])

  const loadRemote = useCallback(async () => {
    const t = tokenRef.current
    const acc = accountRef.current
    if (!t || !acc) {
      setData(EMPTY_DATA)
      updatedAtRef.current = 0
      setSyncStatus('idle')
      setSyncError(null)
      return
    }
    setSyncStatus('loading')
    const cached = readCache(acc.id)
    if (cached) {
      applyingRemote.current = true
      dataRef.current = cached.data
      updatedAtRef.current = cached.updatedAt
      setData(cached.data)
    }
    try {
      const res = await apiGetHousehold(t)
      if (dirtyRef.current || pendingRef.current || savingRef.current) {
        setSyncStatus('online')
        return
      }
      applyingRemote.current = true
      const next = normalize(res.data)
      updatedAtRef.current = res.updatedAt
      dataRef.current = next
      setData(next)
      writeCache(acc.id, next, res.updatedAt)
      setSyncStatus('online')
      setSyncError(null)
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        invalidateSession('登入已過期，請重新登入')
        return
      }
      if (cached) {
        setSyncStatus('offline')
        setSyncError('連唔到伺服器，而家顯示上次同步嘅資料。改動可能唔會傳到另一部裝置。')
      } else {
        setData(EMPTY_DATA)
        setSyncStatus('error')
        setSyncError(e instanceof ApiError ? e.message : '連唔到伺服器，家庭資料暫時載入唔到。')
      }
    }
  }, [invalidateSession])

  useEffect(() => {
    void loadRemote()
  }, [account?.id, token, loadRemote])

  useEffect(() => {
    const tick = async () => {
      if (document.hidden) return
      const t = tokenRef.current
      const acc = accountRef.current
      if (!t || !acc) return
      if (savingRef.current) return
      if (pendingRef.current || dirtyRef.current) {
        void flushSave()
        return
      }
      try {
        const res = await apiGetHousehold(t)
        if (dirtyRef.current || pendingRef.current || savingRef.current) return
        if (res.updatedAt > updatedAtRef.current) {
          applyingRemote.current = true
          const next = normalize(res.data)
          updatedAtRef.current = res.updatedAt
          dataRef.current = next
          setData(next)
          writeCache(acc.id, next, res.updatedAt)
        }
        setSyncStatus('online')
        setSyncError(null)
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          invalidateSession('登入已過期，請重新登入')
          return
        }
        setSyncStatus((s) => (s === 'loading' ? s : 'offline'))
      }
    }
    const id = window.setInterval(() => { void tick() }, 4000)
    const onVis = () => { if (!document.hidden) void tick() }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [flushSave, invalidateSession])

  const setRole = useCallback((r: Role | null) => {
    if (r) sessionStorage.setItem(ROLE_KEY, r)
    else sessionStorage.removeItem(ROLE_KEY)
    setRoleState(r)
  }, [])

  const prevAccountRef = useRef(account)
  useEffect(() => {
    const prev = prevAccountRef.current
    prevAccountRef.current = account
    if (!account) {
      setRole(null)
      return
    }
    if (isHelperAccount(account)) {
      setRole('helper')
      return
    }
    if (prev && isHelperAccount(prev) && !isHelperAccount(account)) {
      setRole('employer')
    }
  }, [account, setRole])

  const mutate = useCallback((fn: (d: AppData) => AppData) => {
    setData((d) => {
      const next = fn(structuredClone(d))
      dataRef.current = next
      scheduleSave()
      return next
    })
  }, [scheduleSave])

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
    const employer = data.household.members.find((m) => m.role === 'employer') ?? EMPTY_DATA.household.members[0]
    const helper = data.household.members.find((m) => m.role === 'helper') ?? EMPTY_DATA.household.members[1]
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
      resetDemo: () => {
        const seed = createSeed()
        const t = tokenRef.current
        const acc = accountRef.current
        if (!t || !acc) {
          setData(seed)
          return
        }
        void (async () => {
          try {
            const res = await apiResetHousehold(t, seed)
            applyingRemote.current = true
            const next = normalize(res.data)
            updatedAtRef.current = res.updatedAt
            dataRef.current = next
            setData(next)
            writeCache(acc.id, next, res.updatedAt)
            setSyncStatus('online')
            setSyncError(null)
          } catch (e) {
            setSyncStatus('offline')
            setSyncError(e instanceof ApiError ? e.message : '重設失敗，請檢查網絡後再試')
          }
        })()
      },
      syncStatus,
      syncError,
      retrySync: () => {
        if (dirtyRef.current || pendingRef.current) void flushSave()
        void loadRemote()
      },
    }
  }, [data, role, setRole, mutate, syncStatus, syncError, loadRemote, flushSave])

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}
