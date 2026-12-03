import { useEffect, useState } from 'react'
import { useStore } from '../../store'
import { Button, Card, Empty, MLText, StatusBadge, TaskIcon } from '../../components/ui'
import { REASONS, t } from '../../i18n'
import { HelperReplyBody } from '../../components/HelperReplyBody'
import { go } from '../../router'
import { todayStr, tr } from '../../util'
import { computeWhatsNew, markSeen } from '../../whatsNew'
import type { DayTask, TimetableSlot } from '../../types'
import { TaskDetail } from './TaskDetail'
import { StepView } from './StepView'
import { ProblemSheet } from './ProblemSheet'

function slotIsNow(s: TimetableSlot): boolean {
  const now = new Date()
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  if (s.startApprox && s.endApprox) return hm >= s.startApprox && hm <= s.endApprox
  return false
}

/**
 * Helper "Today". On iPad landscape / desktop (≥1024px) it becomes the "家務屏":
 * list on the left, the current task / step video on the right.
 */
export function HelperToday({ dayTaskId, stepIndex }: { dayTaskId?: string; stepIndex?: number }) {
  const { data, helper, employer, tasksFor, slotsFor, isRestDay, tpl, setReportStatus } = useStore()
  const lang = helper.uiLang
  const today = todayStr()
  const tasks = tasksFor(today).filter((x) => x.status !== 'skipped' || dayTaskId === x.id)
  const slots = slotsFor(today)
  const rest = isRestDay(today)
  const left = tasks.filter((x) => x.status !== 'done' && x.status !== 'skipped').length
  const replies = data.reports.filter((r) => r.status === 'replied')
  const waiting = data.reports.filter((r) => r.status === 'open')
  const [problemFor, setProblemFor] = useState<string | null>(null)
  const [whatsDismissed, setWhatsDismissed] = useState(false)
  const wn = computeWhatsNew(data, 'helper')

  useEffect(() => {
    markSeen('helper')
  }, [])

  const selected = dayTaskId ? data.dayTasks.find((x) => x.id === dayTaskId) : undefined
  const autoPick = tasks.find((x) => x.status === 'doing' || x.status === 'problem') ?? tasks.find((x) => x.status === 'todo')
  const pane = selected ?? autoPick

  const groups = [
    ...slots.map((s) => ({ slot: s as TimetableSlot | null, items: tasks.filter((x) => x.slotId === s.id) })),
    { slot: null, items: tasks.filter((x) => !x.slotId || !slots.some((s) => s.id === x.slotId)) },
  ].filter((g) => g.items.length)

  const list = (
    <div className="space-y-4">
      {!whatsDismissed && (wn.newReplies > 0 || wn.newThanks > 0) && (
        <Card className="p-4 flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-48">
            <div className="font-semibold text-ink font-serif">{t('whatsNewTitle', lang)}</div>
            <ul className="mt-1 text-sm text-soft space-y-0.5">
              {wn.newReplies > 0 && <li>· {t('whatsNewReply', lang, { n: wn.newReplies })}</li>}
              {wn.newThanks > 0 && <li>· {t('whatsNewThanks', lang, { name: employer.name, n: wn.newThanks })}</li>}
            </ul>
          </div>
          <Button size="sm" variant="ghostViolet" onClick={() => setWhatsDismissed(true)}>
            {t('dismiss', lang)}
          </Button>
        </Card>
      )}

      {/* Waiting-on-reply reassurance — reduce helper stress */}
      {waiting.map((r) => {
        const task = r.dayTaskId ? data.dayTasks.find((x) => x.id === r.dayTaskId) : undefined
        const tp = task ? tpl(task.templateId) : undefined
        return (
          <Card key={r.id} className="p-4">
            <div className="text-sm font-semibold text-ink">{t('waitingBanner', lang, { name: employer.name })}</div>
            <div className="mt-1 text-base">
              {t('openWaiting', lang, { reason: REASONS[r.reason].label[lang] })}
              {tp && (
                <span className="text-soft">
                  {' '}
                  · {tp.icon} {tr(tp.title, lang).text}
                </span>
              )}
            </div>
            {r.text && <div className="mt-1 text-sm text-soft">「{r.text}」</div>}
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="ghost" onClick={() => setReportStatus(r.id, 'withdrawn')}>
                {t('withdraw', lang)}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setReportStatus(r.id, 'resolved')}>
                {t('markResolved', lang)}
              </Button>
            </div>
          </Card>
        )
      })}

      {/* employer replies */}
      {replies.map((r) => {
        const task = r.dayTaskId ? data.dayTasks.find((x) => x.id === r.dayTaskId) : undefined
        const tp = task ? tpl(task.templateId) : undefined
        return (
          <Card key={r.id} className="p-4">
            <div className="text-sm text-indigo font-semibold">{t('replied', lang, { name: employer.name })}</div>
            {tp && (
              <div className="text-xs text-soft">
                {tp.icon} {tr(tp.title, lang).text}
              </div>
            )}
            {r.reply && <HelperReplyBody reply={r.reply} lang={lang} className="mt-1" />}
            <Button size="sm" variant="secondary" className="mt-2" onClick={() => setReportStatus(r.id, 'resolved')}>
              {t('dismiss', lang)} 👍
            </Button>
          </Card>
        )
      })}

      {rest ? (
        <Card className="p-8 text-center">
          <div className="font-serif text-4xl text-seal mb-3">休</div>
          <div className="text-xl font-semibold font-serif">{t('restDay', lang)}</div>
        </Card>
      ) : tasks.length === 0 ? (
        <Empty icon="☕">{t('noTasks', lang)}</Empty>
      ) : (
        <>
          <div className="text-xl font-bold">{left === 0 ? t('allDone', lang) : t('leftToday', lang, { n: left })}</div>
          {groups.map(({ slot, items }) => {
            const now = slot ? slotIsNow(slot) : false
            return (
              <section key={slot?.id ?? 'any'}>
                <h2 className={`mb-2 flex flex-wrap items-center gap-2 font-semibold ${now ? 'text-indigo' : 'text-soft'}`}>
                  <TaskIcon icon={slot?.emoji} size="sm" />
                  {slot ? tr(slot.label, lang).text : t('unscheduled', lang)}
                  {slot?.startApprox && <span className="text-sm font-normal text-soft">~{slot.startApprox}</span>}
                  {now && <span className="text-xs font-semibold text-indigo">{t('nowSlot', lang)}</span>}
                </h2>
                <div className="space-y-3">
                  {items.map((x) => (
                    <HelperTaskCard key={x.id} task={x} active={pane?.id === x.id} onProblem={() => setProblemFor(x.id)} />
                  ))}
                </div>
              </section>
            )
          })}
        </>
      )}
    </div>
  )

  return (
    <>
      <div className="lg:grid lg:grid-cols-[minmax(320px,400px)_1fr] lg:gap-6 items-start">
        <div className={selected ? 'hidden lg:block' : ''}>{list}</div>
        <div className={`${selected ? '' : 'hidden lg:block'} lg:sticky lg:top-20`}>
          {pane && !rest ? (
            stepIndex !== undefined && selected ? (
              <StepView task={selected} index={stepIndex} />
            ) : (
              <TaskDetail task={pane} />
            )
          ) : (
            <div className="hidden lg:block">
              <Empty icon={rest ? '🌴' : '🎉'}>{rest ? t('restDay', lang) : t('allDone', lang)}</Empty>
            </div>
          )}
        </div>
      </div>
      <ProblemSheet open={!!problemFor} onClose={() => setProblemFor(null)} dayTaskId={problemFor ?? undefined} />
    </>
  )
}

function HelperTaskCard({ task, active, onProblem }: { task: DayTask; active: boolean; onProblem: () => void }) {
  const { tpl, helper, employer } = useStore()
  const lang = helper.uiLang
  const template = tpl(task.templateId)
  if (!template) return null
  const doneN = task.stepsDone.filter((s) => template.steps.some((x) => x.id === s)).length
  const total = template.steps.length
  const cta = task.status === 'done' ? t('viewAgain', lang) : doneN > 0 ? t('continue', lang) : t('start', lang)
  const firstUndone = Math.max(0, template.steps.findIndex((s) => !task.stepsDone.includes(s.id)))
  return (
    <Card className={`p-4 transition ${active ? 'lg:border-indigo' : ''} ${task.status === 'done' ? 'opacity-80' : ''}`}>
      <div
        role="button"
        tabIndex={0}
        className="w-full text-left flex items-start gap-3 cursor-pointer"
        onClick={() => go(`/h/task/${task.id}`)}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && go(`/h/task/${task.id}`)}
      >
        <TaskIcon icon={template.icon} size="lg" />
        <span className="flex-1 min-w-0">
          <MLText ml={template.title} lang={lang} className="block text-lg font-bold leading-snug" />
          <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-soft">
            <StatusBadge status={task.status} lang={lang} />
            <span>
              {doneN}/{total} · {t('steps', lang, { n: total })}
            </span>
            {template.steps.some((s) => s.media) && <span>🎥</span>}
          </span>
          {task.status === 'done' && task.thanked && (
            <span className="mt-1 block text-sm font-semibold text-ink">{t('thankedYou', lang, { name: employer.name })}</span>
          )}
          <span className="mt-2 block meter">
            <span className="meter-fill" style={{ width: `${total ? (doneN / total) * 100 : 0}%` }} />
          </span>
        </span>
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="lg" variant="violet" className="flex-1" onClick={() => go(`/h/task/${task.id}/step/${task.status === 'done' ? 0 : firstUndone}`)}>
          {cta} ▶
        </Button>
        <Button size="lg" variant="warn" className="shrink-0 px-3" onClick={onProblem} aria-label={t('hasProblem', lang)}>
          🙋 {t('hasProblemShort', lang)}
        </Button>
      </div>
    </Card>
  )
}
