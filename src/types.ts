export type Lang = 'zh' | 'en' | 'tl' | 'id'
export type TransLang = Exclude<Lang, never>
/** auto = filled by Workers AI on save; manual = employer edited and must be kept */
export type MLSrc = Partial<Record<Lang, 'auto' | 'manual'>>
/**
 * Multilingual text.
 * Employer writes Chinese or English in `zh` (primary field). On save the API fills the other languages.
 * `_src` tracks which translations are auto vs manual. `_sourceLang` records detected source.
 */
export type ML = { zh: string; _src?: MLSrc; _sourceLang?: 'zh' | 'en' } & Partial<Record<Exclude<Lang, 'zh'>, string>>

export type Role = 'employer' | 'helper'

export interface Media {
  kind: 'url' | 'upload'
  url?: string
  fileName?: string
  sizeKB?: number
  /** key into in-memory blob map for same-session preview of fake uploads */
  localKey?: string
}

export interface Step {
  id: string
  text: ML
  media?: Media
}

export interface TaskTemplate {
  id: string
  icon: string
  title: ML
  description: ML
  estMinutes?: number
  steps: Step[]
}

export type TaskStatus = 'todo' | 'doing' | 'done' | 'problem' | 'skipped'
export type DayPart = 'am' | 'pm' | 'eve'

export interface DayTask {
  id: string
  date: string // YYYY-MM-DD
  templateId: string
  slotId?: string
  status: TaskStatus
  stepsDone: string[]
  /** Coarse completion time only (communication, not surveillance) */
  doneSlot?: DayPart
  thanked?: boolean
}

export interface TimetableSlot {
  id: string
  emoji: string
  label: ML
  startApprox?: string // "09:00"
  endApprox?: string
}

export type ProblemReason = 'supplies' | 'unclear' | 'time' | 'cannot' | 'unwell' | 'broken' | 'other'
export type QuickReplyKey = 'skip' | 'buy' | 'demo' | 'tomorrow' | 'thanks'

export interface ProblemReply {
  text?: string
  /** Filled on save: translations of `text` (zh/en/tl/id) with provenance in _src */
  textML?: ML
  quickKey?: QuickReplyKey
  action?: 'skip' | 'move'
  createdAt: number
}

export interface ProblemReport {
  id: string
  date: string
  dayTaskId?: string
  stepId?: string
  reason: ProblemReason
  text?: string
  status: 'open' | 'replied' | 'resolved' | 'withdrawn'
  createdAt: number
  reply?: ProblemReply
}

export interface Member {
  id: string
  role: Role
  name: string
  avatar: string
  uiLang: Lang
}

export interface Household {
  name: string
  restDays: number[] // 0 = Sunday
  members: Member[]
}

/** Items applied to non-rest weekdays so Ethan need not re-plan every morning */
export interface WeekdayPlanItem {
  templateId: string
  slotId?: string
}

export interface AppData {
  version: number
  household: Household
  templates: TaskTemplate[]
  dayTasks: DayTask[]
  defaultSlots: TimetableSlot[]
  slotsByDate: Record<string, TimetableSlot[]>
  reports: ProblemReport[]
  /** Recurring weekday checklist (skipped on rest days) */
  weekdayPlan: WeekdayPlanItem[]
}
