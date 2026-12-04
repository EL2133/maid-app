import { useState } from 'react'
import type { ProblemReport, QuickReplyKey } from '../types'
import { DAYPART, QUICK_REPLIES, REASONS } from '../i18n'
import { useStore, type UndoSnapshot } from '../store'
import { Button, Card, TaskIcon } from './ui'
import { prettyDate } from '../util'

function ago(ts: number) {
  const m = Math.round((Date.now() - ts) / 60000)
  if (m < 1) return '啱啱'
  if (m < 60) return `${m} 分鐘前`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} 小時前`
  return `${Math.round(h / 24)} 日前`
}

export type ReplyToast = { message: string; snap: UndoSnapshot | null }

/** Employer-side card for a helper's "有問題" report with quick replies (feature design §3.4) */
export function EmployerReportCard({ r, onReplied }: { r: ProblemReport; onReplied?: (t: ReplyToast) => void }) {
  const { data, tpl, helper, replyReport } = useStore()
  const [text, setText] = useState('')
  const task = r.dayTaskId ? data.dayTasks.find((t) => t.id === r.dayTaskId) : undefined
  const template = task ? tpl(task.templateId) : undefined
  const stepIdx = template && r.stepId ? template.steps.findIndex((s) => s.id === r.stepId) : -1
  const reason = REASONS[r.reason]

  const finish = (snap: UndoSnapshot | null, label: string) => {
    onReplied?.({ message: label, snap })
  }

  const quick = (k: QuickReplyKey) => {
    const action = QUICK_REPLIES[k].action
    if (action === 'skip' && !confirm(`確認回覆「跳過」？\n「${template?.title.zh ?? '呢樣事項'}」今日會標成唔使做。`)) return
    if (action === 'move' && !confirm(`確認改聽日做？\n「${template?.title.zh ?? '呢樣事項'}」會移去下一個工作日。`)) return
    const snap = replyReport(r.id, { quickKey: k, action, text: text.trim() || undefined })
    const label =
      action === 'skip'
        ? `已回覆「跳過」· ${helper.name} 會見到`
        : action === 'move'
          ? `已改聽日做 · ${helper.name} 會見到`
          : `已回覆 · ${helper.name} 會見到`
    finish(snap, label)
  }

  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <TaskIcon icon={reason.icon} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">
            {helper.name}：{template ? `${template.icon} ${template.title.zh}` : '一般事情'} — {reason.label.zh}
          </div>
          <div className="text-xs text-soft mt-0.5">
            {stepIdx >= 0 && `第 ${stepIdx + 1} 步 · `}
            {prettyDate(r.date)} · {ago(r.createdAt)}
          </div>
          {r.text && (
            <div className="mt-2 rounded-[2px] bg-paper p-3 border border-hairline text-sm">
              「{r.text}」
              {helper.uiLang !== 'zh' && <div className="mt-1 text-xs text-soft">🌐 儲存後會自動翻譯俾姐姐</div>}
            </div>
          )}
        </div>
      </div>
      {r.status === 'open' ? (
        <div className="mt-3 space-y-2">
          <div className="text-xs font-semibold text-soft">快速回覆（會翻譯俾 {helper.name}；自己寫嘅中文或英文會喺儲存時自動翻譯）</div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(QUICK_REPLIES) as QuickReplyKey[])
              .filter((k) => k !== 'thanks')
              .filter((k) => task || !QUICK_REPLIES[k].action)
              .map((k) => (
                <Button key={k} size="sm" variant="secondary" onClick={() => quick(k)}>
                  {QUICK_REPLIES[k].label.zh}
                </Button>
              ))}
          </div>
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="或者自己寫幾句…"
              className="flex-1 min-w-0 min-h-11 rounded-[2px] px-3 border border-hairline bg-raised focus:outline-none focus:border-ink"
            />
            <Button
              size="md"
              disabled={!text.trim()}
              onClick={() => {
                const snap = replyReport(r.id, { text: text.trim(), quickKey: 'thanks' })
                finish(snap, `已回覆 · ${helper.name} 會見到`)
              }}
            >
              回覆
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 text-sm text-soft rounded-[2px] bg-paper p-3 border border-hairline">
          你回覆咗：{r.reply?.quickKey && r.reply.quickKey !== 'thanks' ? QUICK_REPLIES[r.reply.quickKey].label.zh : ''} {r.reply?.text}
          {r.status === 'resolved' && <span className="ml-2 text-ink">· {helper.name} 話已解決 ✓</span>}
          {r.status === 'withdrawn' && <span className="ml-2 text-soft">· 已撤回</span>}
        </div>
      )}
      {task?.doneSlot && <div className="mt-2 text-xs text-soft">{DAYPART[task.doneSlot].zh}做好咗</div>}
    </Card>
  )
}
