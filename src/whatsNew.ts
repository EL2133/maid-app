import type { AppData, Role } from './types'
import { todayStr } from './util'

const seenKey = (role: Role) => `helper-app:seen:${role}`

export function getLastSeen(role: Role): number {
  const n = Number(sessionStorage.getItem(seenKey(role)) || 0)
  return Number.isFinite(n) ? n : 0
}

export function markSeen(role: Role, at = Date.now()) {
  sessionStorage.setItem(seenKey(role), String(at))
}

export interface WhatsNew {
  openReports: number
  newReplies: number
  newThanks: number
  /** employer: tasks completed today that aren't thanked yet */
  unthankedDone: number
  /** helper: day tasks for today (for "new tasks" — all of today's if first open) */
  todayTaskCount: number
  firstOpen: boolean
}

export function computeWhatsNew(data: AppData, role: Role): WhatsNew {
  const last = getLastSeen(role)
  const firstOpen = last === 0
  const today = todayStr()
  const openReports = data.reports.filter((r) => r.status === 'open').length
  const newReplies = data.reports.filter((r) => r.status === 'replied' && (r.reply?.createdAt ?? 0) > last).length
  const todayTasks = data.dayTasks.filter((t) => t.date === today && t.status !== 'skipped')
  const unthankedDone = todayTasks.filter((t) => t.status === 'done' && !t.thanked).length
  // Thanks: done+thanked tasks — we only know "thanked" flag, treat as new if first open of session and any thanked
  const newThanks = todayTasks.filter((t) => t.status === 'done' && t.thanked).length
  return {
    openReports,
    newReplies: firstOpen ? data.reports.filter((r) => r.status === 'replied').length : newReplies,
    newThanks: role === 'helper' ? newThanks : 0,
    unthankedDone,
    todayTaskCount: todayTasks.length,
    firstOpen,
  }
}
