import { useStore } from '../../store'
import { Card, TaskIcon } from '../../components/ui'
import { t } from '../../i18n'
import { go } from '../../router'
import { addDays, todayStr, tr, weekday } from '../../util'

const WD: Record<string, string[]> = {
  zh: ['日', '一', '二', '三', '四', '五', '六'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  tl: ['Lin', 'Lun', 'Mar', 'Miy', 'Huw', 'Biy', 'Sab'],
  id: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
}

function nowHM() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** Read-only timetable for helper: today's flexible slots + this week strip */
export function HelperSchedule() {
  const { helper, slotsFor, tasksFor, isRestDay, tpl } = useStore()
  const lang = helper.uiLang
  const today = todayStr()
  const slots = slotsFor(today)
  const tasks = tasksFor(today).filter((x) => x.status !== 'skipped')
  const rest = isRestDay(today)
  const hm = nowHM()
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i))

  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="text-2xl font-bold">{t('schedule', lang)}</h1>
      <p className="text-soft">{t('flexibleNote', lang)}</p>

      {rest ? (
        <Card className="p-8 text-center">
          <div className="font-serif text-4xl text-seal mb-3">休</div>
          <div className="text-xl font-semibold font-serif">{t('restDay', lang)}</div>
        </Card>
      ) : (
        <ol className="relative space-y-3 border-l border-hairline pl-5 ml-3">
          {slots.map((s) => {
            const now = !!(s.startApprox && s.endApprox && hm >= s.startApprox && hm <= s.endApprox)
            const items = tasks.filter((x) => x.slotId === s.id)
            return (
              <li key={s.id} className="relative">
                <span className={`absolute -left-[1.35rem] top-4 h-2 w-2 rounded-[1px] ${now ? 'bg-indigo' : 'bg-hairline'}`} />
                <Card className={`p-4 ${now ? 'border-indigo' : ''}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <TaskIcon icon={s.emoji} size="lg" />
                    <span className="text-xl font-bold">{tr(s.label, lang).text}</span>
                    {s.startApprox && (
                      <span className="text-soft">
                        ~{s.startApprox}
                        {s.endApprox && `–${s.endApprox}`}
                      </span>
                    )}
                    {now && <span className="text-xs font-semibold text-indigo">{t('nowSlot', lang)}</span>}
                  </div>
                  {items.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {items.map((x) => {
                        const tp = tpl(x.templateId)
                        return (
                          <li key={x.id}>
                            <button onClick={() => go(`/h/task/${x.id}`)} className="w-full flex items-center gap-3 rounded-[2px] bg-paper p-3 min-h-12 border border-hairline text-left hover:bg-paper">
                              <TaskIcon icon={tp?.icon} />
                              <span className="flex-1 text-lg">{tp && tr(tp.title, lang).text}</span>
                              <span>{x.status === 'done' ? '✅' : x.status === 'problem' ? '❗' : x.status === 'doing' ? '◐' : '○'}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </Card>
              </li>
            )
          })}
          {tasks.some((x) => !x.slotId) && (
            <li className="relative">
              <span className="absolute -left-[1.35rem] top-4 h-2 w-2 rounded-[1px] bg-hairline" />
              <Card className="p-4">
                <div className="text-xl font-bold font-serif">{t('unscheduled', lang)}</div>
                <ul className="mt-2 space-y-1">
                  {tasks
                    .filter((x) => !x.slotId)
                    .map((x) => {
                      const tp = tpl(x.templateId)
                      return (
                        <li key={x.id} className="text-lg">
                          {tp?.icon} {tp && tr(tp.title, lang).text}
                        </li>
                      )
                    })}
                </ul>
              </Card>
            </li>
          )}
        </ol>
      )}

      <section>
        <h2 className="font-semibold text-lg mb-2">{t('week', lang)}</h2>
        <div className="grid grid-cols-7 gap-1.5">
          {week.map((d) => {
            const r = isRestDay(d)
            const n = tasksFor(d).length
            return (
              <div key={d} className={`rounded-[2px] p-2 text-center border ${d === today ? 'border-indigo bg-raised' : 'border-hairline bg-raised'}`}>
                <div className="text-xs text-soft">{WD[lang][weekday(d)]}</div>
                <div className="font-bold font-serif tabular-nums">{Number(d.slice(8))}</div>
                <div className="text-xs mt-0.5">{r ? '休' : n ? t('items', lang, { n }) : '—'}</div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
