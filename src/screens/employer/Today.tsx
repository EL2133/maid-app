import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../store'
import { Button, Card, Empty, Sheet, StatusBadge, TaskIcon } from '../../components/ui'
import { useToast } from '../../toast'
import { DateStrip } from '../../components/DateStrip'
import { EmployerReportCard, type ReplyToast } from '../../components/ReportCard'
import { DAYPART, QUICK_REPLIES } from '../../i18n'
import { go } from '../../router'
import { prettyDate, todayStr } from '../../util'
import { computeWhatsNew, markSeen } from '../../whatsNew'
import type { DayTask } from '../../types'

export function EmployerToday({ date, setDate }: { date: string; setDate: (d: string) => void }) {
  const store = useStore()
  const {
    data,
    helper,
    tasksFor,
    slotsFor,
    isRestDay,
    tpl,
    thankAll,
    findPrevWorkday,
    copyDayPlan,
    saveWeekdayPlanFrom,
    applyWeekdayPlan,
    undoSnapshot,
  } = store
  const [adding, setAdding] = useState(false)
  const { toast } = useToast()
  const [whatsDismissed, setWhatsDismissed] = useState(false)
  const tasks = tasksFor(date)
  const slots = slotsFor(date)
  const rest = isRestDay(date)
  const active = tasks.filter((t) => t.status !== 'skipped')
  const done = active.filter((t) => t.status === 'done').length
  const left = active.length - done
  const unthanked = active.filter((t) => t.status === 'done' && !t.thanked)
  const open = data.reports.filter((r) => r.status === 'open')
  const recent = data.reports.filter((r) => r.status !== 'open').slice(0, 4)
  const isToday = date === todayStr()
  const prev = findPrevWorkday(date)
  const planCount = data.weekdayPlan?.length ?? 0
  const wn = computeWhatsNew(data, 'employer')

  useEffect(() => {
    markSeen('employer')
  }, [])

  const groups = [...slots.map((s) => ({ slot: s, items: tasks.filter((t) => t.slotId === s.id) })), { slot: null, items: tasks.filter((t) => !t.slotId || !slots.some((s) => s.id === t.slotId)) }]

  const showToast = (message: string, undo?: () => void) =>
    toast(message, undo ? { actionLabel: '撤銷', onAction: undo } : undefined)

  const onReplied = (rt: ReplyToast) => {
    showToast(rt.message, rt.snap ? () => undoSnapshot(rt.snap!) : undefined)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{isToday ? '今日進度' : '計劃'} · {prettyDate(date)}</h1>
          <p className="text-soft text-sm mt-0.5">編排事項同時段；{helper.name} 有問題會喺度出現。</p>
        </div>
        {!rest && (
          <div className="shrink-0">
            <Button onClick={() => setAdding(true)} title="加入事項">
              ＋ 加入事項
            </Button>
          </div>
        )}
      </div>

      <DateStrip date={date} setDate={setDate} />

      {!whatsDismissed && isToday && (wn.openReports > 0 || wn.unthankedDone > 0) && (
        <Card className="p-4 flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-48">
            <div className="font-semibold text-ink font-serif">打開 App 之後值得睇</div>
            <ul className="mt-1 text-sm text-soft space-y-0.5">
              {wn.openReports > 0 && <li>· {helper.name} 有 {wn.openReports} 個問題等你回覆</li>}
              {wn.unthankedDone > 0 && <li>· {wn.unthankedDone} 樣已做好，可以講聲多謝</li>}
            </ul>
          </div>
          <Button size="sm" variant="ghost" onClick={() => setWhatsDismissed(true)}>
            知道
          </Button>
        </Card>
      )}

      {/* phones / iPad portrait: "需要你回覆" sits on top */}
      {open.length > 0 && (
        <section className="lg:hidden">
          <h2 className="mb-2 font-semibold text-ink">
            需要你回覆 <span className="text-seal">({open.length})</span>
          </h2>
          <div className="space-y-3">
            {open.map((r) => (
              <EmployerReportCard key={r.id} r={r} onReplied={onReplied} />
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_380px] items-start">
        <div className="space-y-4">
          {rest ? (
            <Card className="p-6 text-center">
              <div className="font-serif text-4xl text-seal mb-2">休</div>
              <div className="font-semibold text-lg font-serif">呢日係 {helper.name} 嘅休息日</div>
              <p className="text-sm text-soft mt-1">休息日唔會派事項、唔會發通知。可以喺「時間表」改休息日。</p>
            </Card>
          ) : (
            <>
              <Card className="p-4 flex flex-wrap items-center gap-4">
                <div className="flex-1 min-w-48">
                  <div className="font-semibold">
                    {active.length === 0
                      ? '未有事項'
                      : left === 0
                        ? `都做好咗 🎉 記得同 ${helper.name} 講聲多謝`
                        : `今日仲有 ${left} 樣`}
                  </div>
                  <div className="mt-2 meter">
                    <div className="meter-fill" style={{ width: `${active.length ? (done / active.length) * 100 : 0}%` }} />
                  </div>
                </div>
                <div className="text-sm text-soft">
                  做好咗 {done} / {active.length}
                </div>
                {unthanked.length > 0 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const n = thankAll(date)
                      showToast(`已多謝 ${helper.name} ${n} 樣 🙏`)
                    }}
                  >
                    🙏 多謝全部（{unthanked.length}）
                  </Button>
                )}
              </Card>

              {/* Plan shortcuts — reduce daily re-planning for a busy teacher */}
              <Card className="p-3 flex flex-wrap gap-2 items-center">
                <span className="text-xs font-semibold text-soft mr-1">快速計劃</span>
                {prev && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const n = copyDayPlan(prev, date)
                      showToast(n ? `已複製 ${prettyDate(prev)} 嘅 ${n} 樣` : `呢日已經有晒 ${prettyDate(prev)} 嘅事項`)
                    }}
                  >
                    📋 複製上個工作日
                  </Button>
                )}
                {planCount > 0 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const n = applyWeekdayPlan(date)
                      showToast(n ? `已套用平日預設（+${n}）` : '平日預設嘅事項呢日已經有晒')
                    }}
                  >
                    🔁 套用平日預設（{planCount}）
                  </Button>
                )}
                {tasks.length > 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      saveWeekdayPlanFrom(date)
                      showToast(`已儲存呢日做平日預設（之後一撳就套用）`)
                    }}
                  >
                    ⭐ 設為平日預設
                  </Button>
                )}
              </Card>

              {active.length > 6 && (
                <div className="rounded-[2px] border border-hairline bg-raised p-3 text-sm text-ink">今日事項好多，要唔要分開兩日？（只係提提你）</div>
              )}

              {tasks.length === 0 && (
                <Empty icon="📋">
                  <p>呢日未有事項。</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <Button onClick={() => setAdding(true)}>＋ 由任務庫加入</Button>
                    {planCount > 0 && (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          const n = applyWeekdayPlan(date)
                          showToast(n ? `已套用平日預設（+${n}）` : '冇嘢可加')
                        }}
                      >
                        🔁 套用平日預設
                      </Button>
                    )}
                    {prev && (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          const n = copyDayPlan(prev, date)
                          showToast(n ? `已複製 ${n} 樣` : '冇嘢可加')
                        }}
                      >
                        📋 複製上個工作日
                      </Button>
                    )}
                  </div>
                </Empty>
              )}

              {groups.map(({ slot, items }) =>
                items.length === 0 && slot ? null : items.length === 0 ? null : (
                  <section key={slot?.id ?? 'none'}>
                    <h2 className="mb-2 flex items-center gap-2 font-semibold text-ink">
                      {slot ? (<><TaskIcon icon={slot.emoji} size="sm" /> {slot.label.zh}</>) : '任何時間'}
                      {slot?.startApprox && (
                        <span className="text-xs font-normal text-soft">
                          約 {slot.startApprox}
                          {slot.endApprox && `–${slot.endApprox}`}
                        </span>
                      )}
                    </h2>
                    <div className="space-y-2">
                      {items.map((t) => (
                        <TaskRow key={t.id} t={t} onToast={showToast} />
                      ))}
                    </div>
                  </section>
                ),
              )}
            </>
          )}
        </div>

        <aside className="space-y-4">
          <section className={open.length ? 'hidden lg:block' : ''}>
            <h2 className="mb-2 font-semibold text-ink">
              需要你回覆 {open.length > 0 && <span className="text-seal">({open.length})</span>}
            </h2>
            {open.length === 0 ? (
              <Card className="p-4 text-sm text-soft">暫時冇問題。 {helper.name} 有疑問會即刻喺度見到。</Card>
            ) : (
              <div className="space-y-3">
                {open.map((r) => (
                  <EmployerReportCard key={r.id} r={r} onReplied={onReplied} />
                ))}
              </div>
            )}
          </section>
          {recent.length > 0 && (
            <section>
              <h2 className="mb-2 font-semibold text-ink">最近傾過</h2>
              <div className="space-y-2">
                {recent.map((r) => {
                  const task = r.dayTaskId ? data.dayTasks.find((x) => x.id === r.dayTaskId) : undefined
                  const tp = task ? tpl(task.templateId) : undefined
                  return (
                    <Card key={r.id} className="p-3 text-sm">
                      <div className="font-medium">{tp ? `${tp.icon} ${tp.title.zh}` : '一般事情'}</div>
                      <div className="text-soft">
                        你：{r.reply?.quickKey && r.reply.quickKey !== 'thanks' ? QUICK_REPLIES[r.reply.quickKey].label.zh : ''} {r.reply?.text}
                        {r.status === 'resolved' && ' · 已解決 ✓'}
                        {r.status === 'withdrawn' && ' · 已撤回'}
                      </div>
                    </Card>
                  )
                })}
              </div>
            </section>
          )}
          <Card className="p-4 text-xs text-soft leading-relaxed">
            呢個工具係用嚟講清楚、互相知會。唔記錄位置、上線時間或者做得幾快，只顯示大約「上午／下午／傍晚」做好。
          </Card>
        </aside>
      </div>

      <AddTaskSheet open={adding} onClose={() => setAdding(false)} date={date} />

    </div>
  )
}

function TaskRow({ t, onToast }: { t: DayTask; onToast: (m: string) => void }) {
  const { tpl, slotsFor, updateDayTask, removeDayTask, moveDayTask, thank, helper } = useStore()
  const [manageOpen, setManageOpen] = useState(false)
  const manageRef = useRef<HTMLDivElement>(null)
  const template = tpl(t.templateId)
  useEffect(() => {
    if (!manageOpen) return
    const onDoc = (e: MouseEvent) => {
      if (manageRef.current && !manageRef.current.contains(e.target as Node)) setManageOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setManageOpen(false)
    document.addEventListener('mousedown', onDoc)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      window.removeEventListener('keydown', onKey)
    }
  }, [manageOpen])
  if (!template) return null
  const slots = slotsFor(t.date)
  const doneSteps = t.stepsDone.filter((s) => template.steps.some((x) => x.id === s)).length
  const hasVideo = template.steps.some((s) => s.media)
  const slotLabel = slots.find((s) => s.id === t.slotId)
  return (
    <Card className={`p-3 md:p-4 ${t.status === 'problem' ? 'ring-amber-300' : ''}`}>
      <div className="flex items-start gap-3">
        <TaskIcon icon={template.icon} size="lg" className="mt-0.5" />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => go(`/e/tasks/${template.id}`)} className="font-semibold text-left hover:underline">
              {template.title.zh}
            </button>
            <StatusBadge status={t.status} />
            {hasVideo && <span className="text-xs text-soft">有示範片</span>}
          </div>
          <div className="text-sm text-soft mt-1">
            步驟 {doneSteps}/{template.steps.length}
            {slotLabel && ` · ${slotLabel.label.zh}`}
            {!slotLabel && t.slotId === undefined && ' · 任何時間'}
            {t.doneSlot && ` · ${DAYPART[t.doneSlot].zh}做好咗`}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {t.status === 'done' &&
              (t.thanked ? (
                <span className="text-sm text-ink">已講多謝</span>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    thank(t.id)
                    onToast(`已多謝 ${helper.name} 🙏`)
                  }}
                >
                  多謝 {helper.name}
                </Button>
              ))}
            <div className="relative" ref={manageRef}>
              <Button size="sm" variant="ghost" aria-expanded={manageOpen} aria-haspopup="menu" onClick={() => setManageOpen((o) => !o)}>
                管理
              </Button>
              {manageOpen && (
                <div role="menu" className="absolute right-0 z-20 mt-1 w-56 rounded-[2px] bg-raised p-2 border border-hairline space-y-1">
                  <label className="block px-2 pt-1 text-xs font-semibold text-soft">時段</label>
                  <select
                    value={t.slotId ?? ''}
                    onChange={(e) => updateDayTask(t.id, { slotId: e.target.value || undefined })}
                    className="w-full min-h-10 rounded-[2px] px-2 border border-hairline bg-raised text-sm"
                    aria-label="時段"
                  >
                    {slots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.emoji} {s.label.zh}
                      </option>
                    ))}
                    <option value="">任何時間</option>
                  </select>
                  <div className="flex gap-1 pt-1">
                    <Button size="sm" variant="secondary" className="flex-1" onClick={() => moveDayTask(t.id, -1)} aria-label="上移">
                      ↑ 上移
                    </Button>
                    <Button size="sm" variant="secondary" className="flex-1" onClick={() => moveDayTask(t.id, 1)} aria-label="下移">
                      ↓ 下移
                    </Button>
                  </div>
                  {t.status !== 'skipped' && t.status !== 'done' && (
                    <button
                      type="button"
                      className="w-full min-h-11 rounded-[2px] px-3 text-left text-sm font-semibold text-ink hover:bg-paper"
                      onClick={() => {
                        updateDayTask(t.id, { status: 'skipped' })
                        setManageOpen(false)
                        onToast('已標成今日唔使做')
                      }}
                    >
                      今日唔使做
                    </button>
                  )}
                  {t.status === 'skipped' && (
                    <button
                      type="button"
                      className="w-full min-h-11 rounded-[2px] px-3 text-left text-sm font-semibold text-ink hover:bg-paper"
                      onClick={() => {
                        updateDayTask(t.id, { status: 'todo', stepsDone: [] })
                        setManageOpen(false)
                      }}
                    >
                      恢復
                    </button>
                  )}
                  <button
                    type="button"
                    className="w-full min-h-11 rounded-[2px] px-3 text-left text-sm font-semibold text-danger hover:bg-danger/5"
                    onClick={() => {
                      if (confirm(`由呢日移除「${template.title.zh}」？`)) {
                        removeDayTask(t.id)
                        setManageOpen(false)
                      }
                    }}
                  >
                    移除
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}

function AddTaskSheet({ open, onClose, date }: { open: boolean; onClose: () => void; date: string }) {
  const { data, slotsFor, addDayTask, tasksFor, newTemplate } = useStore()
  const slots = slotsFor(date)
  const [slotId, setSlotId] = useState<string>('')
  const existing = new Set(tasksFor(date).map((t) => t.templateId))
  const slot = slotId || slots[0]?.id
  return (
    <Sheet open={open} onClose={onClose} title={`加入事項 · ${prettyDate(date)}`}>
      <label className="block text-sm font-semibold text-soft mb-1">時段（大約就得）</label>
      <div className="flex flex-wrap gap-2 mb-4">
        {slots.map((s) => (
          <button key={s.id} onClick={() => setSlotId(s.id)} className={`min-h-11 rounded-[2px] px-3 border ${slot === s.id ? 'border-ink font-semibold bg-paper' : 'border-hairline'}`}>
            {s.emoji} {s.label.zh}
          </button>
        ))}
        <button onClick={() => setSlotId('none')} className={`min-h-11 rounded-[2px] px-3 border ${slot === 'none' ? 'border-ink font-semibold bg-paper' : 'border-hairline'}`}>
          🕊️ 任何時間
        </button>
      </div>
      <div className="text-sm font-semibold text-soft mb-1">由任務庫揀</div>
      <div className="space-y-2">
        {data.templates.map((tp) => (
          <button
            key={tp.id}
            onClick={() => {
              addDayTask(date, tp.id, slot === 'none' ? undefined : slot)
              onClose()
            }}
            className="w-full flex items-center gap-3 rounded-[2px] p-3 border border-hairline hover:bg-paper text-left min-h-14"
          >
            <TaskIcon icon={tp.icon} />
            <span className="flex-1">
              <span className="font-medium">{tp.title.zh}</span>
              <span className="block text-xs text-soft">
                {tp.steps.length} 步 {tp.steps.some((s) => s.media) && '· 🎥'} {existing.has(tp.id) && '· 呢日已經有'}
              </span>
            </span>
            <span className="text-ink font-semibold">＋</span>
          </button>
        ))}
      </div>
      <Button
        variant="secondary"
        className="w-full mt-4"
        onClick={() => {
          const id = newTemplate()
          addDayTask(date, id, slot === 'none' ? undefined : slot)
          onClose()
          go(`/e/tasks/${id}`)
        }}
      >
        ✏️ 新建事項（之後加步驟同片）
      </Button>
    </Sheet>
  )
}
