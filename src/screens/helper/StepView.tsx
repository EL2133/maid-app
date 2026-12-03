import { useState } from 'react'
import { useStore } from '../../store'
import { Button, MLText, VideoBox } from '../../components/ui'
import { canSpeak, speak, t } from '../../i18n'
import { go } from '../../router'
import { tr } from '../../util'
import type { DayTask } from '../../types'
import { ProblemSheet } from './ProblemSheet'

/** Video-first single step view (UI structure §2.3 Step View) */
export function StepView({ task, index }: { task: DayTask; index: number }) {
  const { tpl, helper, toggleStep } = useStore()
  const lang = helper.uiLang
  const [problem, setProblem] = useState(false)
  const [finished, setFinished] = useState(false)
  const template = tpl(task.templateId)
  if (!template) return null
  const n = template.steps.length
  const i = Math.min(Math.max(0, index || 0), n - 1)
  const step = template.steps[i]

  if (finished || !step) {
    return (
      <div className="text-center py-12 space-y-4">
        <div className="text-2xl font-bold">{t('taskDoneTitle', lang)}</div>
        <div className="text-lg text-soft">
          {template.icon} {tr(template.title, lang).text}
        </div>
        <Button size="lg" variant="violet" onClick={() => go('/h/today')}>
          {t('backToToday', lang)}
        </Button>
      </div>
    )
  }

  const done = task.stepsDone.includes(step.id)
  const markDone = () => {
    if (!done) toggleStep(task.id, step.id)
    const othersDone = template.steps.every((s) => s.id === step.id || task.stepsDone.includes(s.id))
    if (othersDone) setFinished(true)
    else if (i < n - 1) go(`/h/task/${task.id}/step/${i + 1}`)
    else {
      const firstUndone = template.steps.findIndex((s) => s.id !== step.id && !task.stepsDone.includes(s.id))
      go(`/h/task/${task.id}/step/${firstUndone}`)
    }
  }
  const text = tr(step.text, lang).text

  return (
    <div className="space-y-4 pb-4">
      <div className="flex items-center justify-between gap-2">
        <Button size="sm" variant="ghostViolet" onClick={() => go(`/h/task/${task.id}`)}>
          ‹ {template.icon} <span className="truncate max-w-[40vw] lg:max-w-xs">{tr(template.title, lang).text}</span>
        </Button>
        <span className="text-sm font-semibold text-soft">{t('stepOf', lang, { i: i + 1, n })}</span>
      </div>

      {/* step dots */}
      <div className="flex gap-1.5">
        {template.steps.map((s, j) => (
          <button
            key={s.id}
            onClick={() => go(`/h/task/${task.id}/step/${j}`)}
            className={`h-0.5 flex-1 rounded-none ${task.stepsDone.includes(s.id) ? 'bg-ink' : j === i ? 'bg-indigo' : 'bg-hairline'}`}
            aria-label={t('stepOf', lang, { i: j + 1, n })}
          />
        ))}
      </div>

      <VideoBox media={step.media} lang={lang} />

      <div className="rounded-[2px] bg-raised border border-hairline p-4 md:p-5">
        <div className="flex items-start gap-3">
          <span className="h-9 w-9 shrink-0 rounded-[2px] border border-indigo text-indigo grid place-items-center font-serif font-bold">{i + 1}</span>
          <MLText ml={step.text} lang={lang} as="p" className="flex-1 text-xl md:text-2xl font-medium leading-relaxed" />
        </div>
        {canSpeak(lang) && text && (
          <button onClick={() => speak(text, lang)} className="mt-3 min-h-11 rounded-[2px] px-3 text-indigo border border-indigo hover:bg-indigo/5">
            {t('speak', lang)}
          </button>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        {done ? (
          <Button size="lg" variant="secondary" onClick={() => toggleStep(task.id, step.id)}>
            {t('undoStep', lang)}
          </Button>
        ) : (
          <Button size="lg" variant="success" className="text-xl" onClick={markDone}>
            {t('doneStep', lang)}
          </Button>
        )}
        <Button size="lg" variant="warn" onClick={() => setProblem(true)}>
          {t('hasProblem', lang)}
        </Button>
      </div>

      <div className="flex justify-between gap-2">
        <Button variant="ghostViolet" disabled={i === 0} onClick={() => go(`/h/task/${task.id}/step/${i - 1}`)}>
          {t('prev', lang)}
        </Button>
        {i < n - 1 ? (
          <Button variant="ghostViolet" onClick={() => go(`/h/task/${task.id}/step/${i + 1}`)}>
            {t('next', lang)}
          </Button>
        ) : (
          <Button variant="ghostViolet" onClick={() => go(`/h/task/${task.id}`)}>
            {t('back', lang)}
          </Button>
        )}
      </div>
      <ProblemSheet open={problem} onClose={() => setProblem(false)} dayTaskId={task.id} stepId={step.id} />
    </div>
  )
}
