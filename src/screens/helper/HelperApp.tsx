import { useEffect, useState } from 'react'
import { AppShell } from '../../components/AppShell'
import { HouseLogo } from '../../components/Logo'
import { useStore } from '../../store'
import { LANGS, t } from '../../i18n'
import { go } from '../../router'
import { HelperToday } from './Today'
import { HelperSchedule } from './Schedule'
import { HelperMe } from './Me'
import type { Lang } from '../../types'

const FONT_KEY = 'helper-app:font'

export function HelperApp({ route }: { route: string[] }) {
  const { helper, setLang, data } = useStore()
  const lang = helper.uiLang
  const [font, setFont] = useState<number>(() => Number(localStorage.getItem(FONT_KEY)) || 18)
  useEffect(() => {
    localStorage.setItem(FONT_KEY, String(font))
    document.documentElement.style.fontSize = `${font}px`
    return () => {
      document.documentElement.style.fontSize = ''
    }
  }, [font])

  const tab = route[0] === 'task' ? 'today' : route[0] ?? 'today'
  const replies = data.reports.filter((r) => r.status === 'replied').length
  const items = [
    { key: 'today', label: t('today', lang), path: '/h/today', badge: replies },
    { key: 'schedule', label: t('schedule', lang), path: '/h/schedule' },
    { key: 'me', label: t('me', lang), path: '/h/me' },
  ]

  return (
    <AppShell
      accent="violet"
      items={items}
      active={tab}
      header={
        <div className="mx-auto max-w-6xl flex items-center justify-between gap-3 px-4 md:px-6 min-h-16 md:min-h-[4.25rem] py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="md:hidden">
              <HouseLogo size={52} />
            </span>
            <span className="hidden md:inline text-2xl shrink-0">{helper.avatar}</span>
            <span className="font-bold font-serif leading-tight">{t('hello', lang, { name: helper.name })}</span>
          </div>
          <label className="shrink-0 flex items-center gap-1">
            <span className="sr-only">{t('language', lang)}</span>
            <select value={lang} onChange={(e) => setLang(helper.id, e.target.value as Lang)} className="min-h-11 max-w-32 md:max-w-none rounded-[2px] border border-hairline bg-raised px-2 text-sm font-medium">
              {LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.native}
                </option>
              ))}
            </select>
          </label>
        </div>
      }
    >
      {(route[0] === undefined || route[0] === 'today') && <HelperToday />}
      {route[0] === 'task' && <HelperToday dayTaskId={route[1]} stepIndex={route[2] === 'step' ? Number(route[3]) : undefined} />}
      {route[0] === 'schedule' && <HelperSchedule />}
      {route[0] === 'me' && <HelperMe font={font} setFont={setFont} />}
      {!['today', 'task', 'schedule', 'me', undefined].includes(route[0]) && (
        <button className="underline" onClick={() => go('/h/today')}>
          {t('backToToday', lang)}
        </button>
      )}
    </AppShell>
  )
}
