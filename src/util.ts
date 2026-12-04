import type { DayPart, Lang, ML } from './types'

export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`

export function ymd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
export const todayStr = () => ymd(new Date())
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + n)
  return ymd(dt)
}
export function weekday(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).getDay()
}
const WD_ZH = ['日', '一', '二', '三', '四', '五', '六']
export const weekdayZh = (n: number) => `星期${WD_ZH[n]}`
export function prettyDate(date: string): string {
  const [, m, d] = date.split('-').map(Number)
  return `${m}月${d}日（${WD_ZH[weekday(date)]}）`
}

export function currentDayPart(d = new Date()): DayPart {
  const h = d.getHours()
  if (h < 12) return 'am'
  if (h < 18) return 'pm'
  return 'eve'
}

/** Pick text in the requested language; fall back to original zh */
export function tr(ml: ML | undefined, lang: Lang): { text: string; translated: boolean; missing: boolean } {
  if (!ml) return { text: '', translated: false, missing: false }
  if (lang === 'zh') {
    const zh = (ml.zh || '').trim()
    if (zh) {
      const translated = ml._sourceLang === 'en'
      return { text: ml.zh, translated, missing: false }
    }
    // English original not yet translated into zh
    if (ml._sourceLang === 'en' && (ml.en || '').trim()) return { text: ml.en!, translated: false, missing: true }
    return { text: ml.zh || '', translated: false, missing: false }
  }
  const t = ml[lang]
  if (t && t.trim()) {
    const translated = !(ml._sourceLang === lang)
    return { text: t, translated, missing: false }
  }
  // Fall back to employer source text
  if (ml._sourceLang === 'en' && (ml.en || '').trim()) return { text: ml.en!, translated: false, missing: true }
  return { text: ml.zh, translated: false, missing: true }
}

/** Convert a YouTube / Vimeo link to embeddable URL; returns null if direct video file */
export function embedUrl(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname.includes('youtu.be')) return `https://www.youtube.com/embed/${u.pathname.slice(1)}`
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v')
      if (v) return `https://www.youtube.com/embed/${v}`
      if (u.pathname.startsWith('/shorts/')) return `https://www.youtube.com/embed/${u.pathname.split('/')[2]}`
      if (u.pathname.startsWith('/embed/')) return url
    }
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean).pop()
      return `https://player.vimeo.com/video/${id}`
    }
  } catch {
    return null
  }
  return null
}

/** Same-session previews for "uploaded" files (demo: files are not persisted) */
export const sessionBlobs = new Map<string, string>()

export const FONT_SIZES = [16, 18, 20]
