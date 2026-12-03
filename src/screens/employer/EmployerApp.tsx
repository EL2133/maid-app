import { useState } from 'react'
import { AppShell } from '../../components/AppShell'
import { HouseLogo } from '../../components/Logo'
import { useStore } from '../../store'
import { go } from '../../router'
import { todayStr } from '../../util'
import { EmployerToday } from './Today'
import { Library } from './Library'
import { EmployerSchedule } from './Schedule'
import { EmployerMe } from './Me'

export function EmployerApp({ route }: { route: string[] }) {
  const { data, employer, helper, setRole } = useStore()
  const [date, setDate] = useState(todayStr())
  const tab = route[0] ?? 'today'
  const open = data.reports.filter((r) => r.status === 'open').length

  const items = [
    { key: 'today', label: '今日', path: '/e/today', badge: open },
    { key: 'tasks', label: '任務庫', path: '/e/tasks' },
    { key: 'schedule', label: '時間表', path: '/e/schedule' },
    { key: 'me', label: '我的', path: '/e/me' },
  ]
  const switchRole = () => {
    setRole(null)
    go('/')
  }

  return (
    <AppShell
      items={items}
      active={tab}
      header={
        <div className="mx-auto max-w-6xl flex items-center justify-between gap-3 px-4 md:px-6 min-h-16 md:min-h-[4.25rem] py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="md:hidden">
              <HouseLogo size={52} />
            </span>
            <div className="min-w-0">
              <div className="font-bold font-serif truncate">{data.household.name}</div>
              <div className="text-xs text-soft truncate">
                {employer.avatar} {employer.name}（僱主）· 幫手：{helper.name}
              </div>
            </div>
          </div>
          <button onClick={switchRole} className="shrink-0 min-h-11 rounded-[2px] px-3 text-sm font-medium text-ink border border-ink hover:bg-ink/5">
            <span className="hidden sm:inline">切換角色</span>
            <span className="sm:hidden">切換</span>
          </button>
        </div>
      }
      footer={<div className="hidden lg:block text-xs text-soft px-2">示範版 v1.2 · 資料存於本機</div>}
    >
      {tab === 'today' && <EmployerToday date={date} setDate={setDate} />}
      {tab === 'tasks' && <Library selectedId={route[1]} date={date} />}
      {tab === 'schedule' && <EmployerSchedule date={date} setDate={setDate} />}
      {tab === 'me' && <EmployerMe />}
    </AppShell>
  )
}
