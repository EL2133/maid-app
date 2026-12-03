import { useStore } from '../store'
import { addDays, todayStr, weekday } from '../util'

const WD = ['日', '一', '二', '三', '四', '五', '六']

/** Signature move: household day rhythm strip (selected + rest-day treatment). */
export function DateStrip({ date, setDate, accent = 'teal' }: { date: string; setDate: (d: string) => void; accent?: 'teal' | 'violet' }) {
  const { isRestDay, tasksFor } = useStore()
  const today = todayStr()
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i))
  const mark = accent === 'violet' ? 'bg-indigo' : 'bg-seal'
  return (
    <div role="tablist" aria-label="本週日子" className="flex gap-1 overflow-x-auto pb-1 -mx-1 px-1">
      {days.map((d) => {
        const rest = isRestDay(d)
        const n = tasksFor(d).filter((t) => t.status !== 'skipped').length
        const sel = d === date
        return (
          <button
            key={d}
            role="tab"
            aria-selected={sel}
            onClick={() => setDate(d)}
            className={`relative shrink-0 w-[4.25rem] md:w-20 py-2 text-center min-h-14 ${sel ? 'text-ink' : 'text-soft hover:text-ink'}`}
          >
            <div className="text-[0.7rem] font-medium tracking-wide">{d === today ? '今日' : `週${WD[weekday(d)]}`}</div>
            <div className="font-serif text-xl font-bold tabular-nums leading-tight mt-0.5">{Number(d.slice(8))}</div>
            <div className={`mt-0.5 text-[0.7rem] font-medium ${rest && !sel ? 'text-seal' : ''}`}>
              {rest ? '休' : n ? `${n} 樣` : '—'}
            </div>
            {sel && <span className={`absolute left-3 right-3 bottom-0 h-px ${mark}`} aria-hidden />}
          </button>
        )
      })}
    </div>
  )
}
