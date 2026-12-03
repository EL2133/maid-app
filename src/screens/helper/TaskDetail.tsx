import { useState } from 'react'
import { useStore } from '../../store'
import { Button, Card, MLText, StatusBadge, TaskIcon } from '../../components/ui'
import { t } from '../../i18n'
import { go } from '../../router'
import type { DayTask } from '../../types'
import { ProblemSheet } from './ProblemSheet'

export function TaskDetail({ task }: { task: DayTask }) {
  const { tpl, helper, toggleStep } = useStore()
  const lang = helper.uiLang
  const [problem, setProblem] = useState(false)
  const template = tpl(task.templateId)
  if (!template) return null
  const firstUndone = Math.max(0, template.steps.findIndex((s) => !task.stepsDone.includes(s.id)))
  const doneN = template.steps.filter((s) => task.stepsDone.includes(s.id)).length

  return (
    <div className="space-y-4">
      <Button size="sm" variant="ghostViolet" className="lg:hidden" onClick={() => go('/h/today')}>
        {t('back', lang)}
      </Button>
      <Card className="p-5">
        <div className="flex items-start gap-4">
          <TaskIcon icon={template.icon} size="lg" />
          <div className="flex-1 min-w-0">
            <MLText ml={template.title} lang={lang} as="h1" className="text-2xl font-bold leading-snug" />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={task.status} lang={lang} big />
              <span className="text-soft">
                {doneN}/{template.steps.length}
              </span>
            </div>
          </div>
        </div>
        {template.description.zh && <MLText ml={template.description} lang={lang} as="p" className="mt-4 text-lg text-ink bg-paper rounded-[2px] p-3 border border-hairline" />}
      </Card>

      <ol className="space-y-2">
        {template.steps.map((s, i) => {
          const done = task.stepsDone.includes(s.id)
          return (
            <li key={s.id}>
              <Card className={`flex items-stretch overflow-hidden ${done ? 'bg-paper' : ''}`}>
                <button
                  onClick={() => toggleStep(task.id, s.id)}
                  className="shrink-0 w-16 grid place-items-center border-r border-hairline"
                  aria-label={done ? t('undoStep', lang) : t('doneStep', lang)}
                  aria-pressed={done}
                >
                  <span className={`h-9 w-9 rounded-[2px] grid place-items-center text-xl font-bold border ${done ? 'bg-ink border-ink text-paper' : 'border-hairline bg-raised text-transparent'}`}>✓</span>
                </button>
                <button onClick={() => go(`/h/task/${task.id}/step/${i}`)} className="flex-1 text-left p-3 min-h-16 flex items-center gap-3">
                  <span className="text-sm font-bold font-serif text-indigo shrink-0">{i + 1}</span>
                  <span className={`flex-1 text-lg leading-snug ${done ? 'text-soft line-through decoration-hairline' : ''}`}>{s.text[lang] || s.text.zh}</span>
                  {s.media && <span className="text-xl shrink-0">🎥</span>}
                  <span className="text-hairline text-2xl shrink-0">›</span>
                </button>
              </Card>
            </li>
          )
        })}
      </ol>

      <div className="flex gap-2 sticky bottom-20 md:bottom-4">
        <Button size="lg" variant="violet" className="flex-[2]" onClick={() => go(`/h/task/${task.id}/step/${task.status === 'done' ? 0 : firstUndone}`)}>
          ▶ {task.status === 'done' ? t('viewAgain', lang) : doneN ? t('continue', lang) : t('start', lang)}
        </Button>
        <Button size="lg" variant="warn" className="flex-1" onClick={() => setProblem(true)}>
          {t('hasProblem', lang)}
        </Button>
      </div>
      <ProblemSheet open={problem} onClose={() => setProblem(false)} dayTaskId={task.id} />
    </div>
  )
}
