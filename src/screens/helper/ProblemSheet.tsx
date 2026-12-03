import { useEffect, useState } from 'react'
import { useStore } from '../../store'
import { Button, Sheet } from '../../components/ui'
import { REASONS, t } from '../../i18n'
import { todayStr, tr } from '../../util'
import type { ProblemReason } from '../../types'

/** Primary reasons shown first; remainder under 「其他…」 (clarify). */
const PRIMARY: ProblemReason[] = ['supplies', 'unclear', 'cannot', 'time']

const CHIP_KEYS = ['noteChipEmpty', 'noteChipHelp', 'noteChipUnsafe', 'noteChipLater'] as const

/** "有問題" report — ≤3 taps: reason → (optional note / chip) → send */
export function ProblemSheet({ open, onClose, dayTaskId, stepId }: { open: boolean; onClose: () => void; dayTaskId?: string; stepId?: string }) {
  const { helper, employer, addReport, data, tpl } = useStore()
  const lang = helper.uiLang
  const [reason, setReason] = useState<ProblemReason | null>(null)
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)
  const [showMore, setShowMore] = useState(false)
  useEffect(() => {
    if (open) {
      setReason(null)
      setText('')
      setSent(false)
      setShowMore(false)
    }
  }, [open])

  const task = dayTaskId ? data.dayTasks.find((x) => x.id === dayTaskId) : undefined
  const template = task ? tpl(task.templateId) : undefined
  const allowed = (Object.keys(REASONS) as ProblemReason[]).filter((r) => dayTaskId || r !== 'time')
  const primary = PRIMARY.filter((r) => allowed.includes(r))
  const secondary = allowed.filter((r) => !PRIMARY.includes(r))
  const reasonInSecondary = reason && secondary.includes(reason)

  const ReasonTile = ({ r }: { r: ProblemReason }) => (
    <button
      key={r}
      type="button"
      onClick={() => setReason(r)}
      className={`flex flex-col items-center justify-center gap-1 rounded-[2px] p-2 min-h-20 border text-center ${reason === r ? 'border-ink font-semibold bg-paper' : 'border-hairline hover:bg-paper'}`}
    >
      <span className="text-3xl" aria-hidden>
        {REASONS[r].icon}
      </span>
      <span className="leading-tight">{REASONS[r].label[lang]}</span>
    </button>
  )

  return (
    <Sheet open={open} onClose={onClose}>
      {sent ? (
        <div className="text-center py-6">
          <div className="text-2xl font-bold font-serif">{t('sentTitle', lang, { name: employer.name })}</div>
          <p className="mt-2 text-soft text-lg">{t('sentSub', lang)}</p>
          <Button size="lg" className="mt-6 w-full" onClick={onClose}>
            {t('ok', lang)}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold">{t('problemTitle', lang)}</h2>
            <p className="text-soft">{t('problemSub', lang)}</p>
            {template && (
              <p className="mt-1 text-sm text-soft">
                <span aria-hidden>{template.icon} </span>
                {tr(template.title, lang).text}
              </p>
            )}
          </div>
          <div>
            <div className="text-sm font-semibold text-soft mb-2">{t('chooseReason', lang)}</div>
            <div className="grid grid-cols-2 gap-2">
              {primary.map((r) => (
                <ReasonTile key={r} r={r} />
              ))}
            </div>
            {secondary.length > 0 && (
              <div className="mt-2">
                <button
                  type="button"
                  className="min-h-11 w-full rounded-[2px] px-3 text-left text-sm font-semibold text-soft border border-hairline hover:bg-paper"
                  aria-expanded={showMore || !!reasonInSecondary}
                  onClick={() => setShowMore((v) => !v)}
                >
                  {t('moreReasons', lang)}
                  {showMore || reasonInSecondary ? ' ▾' : ' …'}
                </button>
                {(showMore || reasonInSecondary) && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {secondary.map((r) => (
                      <ReasonTile key={r} r={r} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          <div>
            <div className="text-sm font-semibold text-soft mb-2">{t('quickNotes', lang)}</div>
            <div className="flex flex-wrap gap-2 mb-2">
              {CHIP_KEYS.map((k) => {
                const label = t(k, lang)
                const on = text === label
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setText(on ? '' : label)}
                    className={`min-h-11 rounded-[2px] px-3 text-sm border ${on ? 'border-ink font-semibold' : 'border-hairline hover:bg-paper'}`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder={t('addNote', lang)} className="input text-lg" />
          </div>
          <div className="sticky -bottom-8 -mx-5 px-5 pt-3 pb-2 bg-raised border-t border-hairline flex gap-2">
            <Button variant="secondary" size="lg" className="flex-1" onClick={onClose}>
              {t('cancel', lang)}
            </Button>
            <Button
              size="lg"
              className="flex-[2]"
              disabled={!reason}
              onClick={() => {
                if (!reason) return
                addReport({ date: task?.date ?? todayStr(), dayTaskId, stepId, reason, text: text.trim() || undefined })
                setSent(true)
              }}
            >
              {t('send', lang)}
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
