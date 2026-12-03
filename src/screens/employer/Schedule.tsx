import { useEffect, useState } from 'react'
import { useStore } from '../../store'
import { useToast } from '../../toast'
import { Button, Card, Sheet, TaskIcon } from '../../components/ui'
import { DateStrip } from '../../components/DateStrip'
import { addDays, prettyDate, todayStr, uid, weekday } from '../../util'
import type { TimetableSlot } from '../../types'

const WD = ['日', '一', '二', '三', '四', '五', '六']
const EMOJIS = ['🌅', '☀️', '🍚', '☕', '🌇', '🌙', '🧒', '🛒']

export function EmployerSchedule({ date, setDate }: { date: string; setDate: (d: string) => void }) {
  const { data, helper, slotsFor, saveSlots, saveDefaultSlots, resetSlots, setRestDays, isRestDay, tasksFor, tpl, addDayTask, removeDayTask } = useStore()
  const { toast } = useToast()
  const [draft, setDraft] = useState<TimetableSlot[]>(() => structuredClone(slotsFor(date)))
  const [dirty, setDirty] = useState(false)
  const [addingSlotId, setAddingSlotId] = useState<string | null>(null)
  useEffect(() => {
    setDraft(structuredClone(slotsFor(date)))
    setDirty(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, data.slotsByDate, data.defaultSlots])

  const upd = (i: number, patch: Partial<TimetableSlot>) => {
    setDraft((d) => d.map((s, j) => (j === i ? { ...s, ...patch } : s)))
    setDirty(true)
  }
  const rest = isRestDay(date)
  const custom = !!data.slotsByDate[date]
  const week = Array.from({ length: 7 }, (_, i) => addDays(todayStr(), i))

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">時間表</h1>
        <p className="text-sm text-soft">以「時段」為主，大約時間就得，唔使鎖死分鐘。</p>
      </div>

      {/* Week overview — side-by-side on iPad landscape / desktop */}
      <Card className="p-4 hidden lg:block">
        <h2 className="font-semibold mb-3">本週一覽</h2>
        <div className="grid grid-cols-7 gap-2">
          {week.map((d) => {
            const r = isRestDay(d)
            const ts = tasksFor(d)
            return (
              <button key={d} onClick={() => setDate(d)} className={`rounded-[2px] p-2 text-left border min-h-32 align-top ${d === date ? 'border-ink bg-paper' : 'border-hairline hover:bg-paper'}`}>
                <div className="text-xs text-soft">{d === todayStr() ? '今日' : `星期${WD[weekday(d)]}`}</div>
                <div className="font-bold font-serif tabular-nums">{Number(d.slice(8))}日</div>
                {r ? (
                  <div className="mt-2 text-sm text-seal font-serif">休</div>
                ) : (
                  <ul className="mt-1 space-y-0.5 text-xs text-soft">
                    {ts.slice(0, 4).map((t) => {
                      const tp = tpl(t.templateId)
                      const sl = slotsFor(d).find((s) => s.id === t.slotId)
                      return (
                        <li key={t.id} className="truncate">
                          {sl?.emoji ?? ''} {tp?.icon} {tp?.title.zh}
                        </li>
                      )
                    })}
                    {ts.length > 4 && <li>＋{ts.length - 4} 樣</li>}
                    {ts.length === 0 && <li className="text-soft">—</li>}
                  </ul>
                )}
              </button>
            )
          })}
        </div>
      </Card>

      <div className="lg:hidden">
        <DateStrip date={date} setDate={setDate} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px] items-start">
        <Card className="p-4 md:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-lg">{prettyDate(date)} 嘅時段</h2>
            <span className="text-xs text-soft">{custom ? '呢日有自訂時段' : '用緊預設時段'}</span>
          </div>
          {rest ? (
            <div className="space-y-3">
              <div className="rounded-[2px] border border-hairline p-4 text-ink">呢日係 {helper.name} 嘅休息日，唔使排時段。</div>
              <div className="rounded-[2px] border border-hairline p-3">
                <SlotTasks
                  heading="呢日已排嘅事項"
                  tasks={tasksFor(date)}
                  titleOf={(id) => {
                    const tp = tpl(id)
                    return `${tp?.icon ?? ''} ${tp?.title.zh ?? '事項'}`.trim()
                  }}
                  onRemove={(id, name) => {
                    if (confirm(`由呢日移除「${name}」？`)) {
                      removeDayTask(id)
                      toast('已移除呢樣事項')
                    }
                  }}
                />
              </div>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {draft.map((s, i) => {
                  const count = tasksFor(date).filter((t) => t.slotId === s.id).length
                  return (
                    <li key={s.id} className="rounded-[2px] border border-hairline p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <select value={s.emoji} onChange={(e) => upd(i, { emoji: e.target.value })} className="min-h-11 rounded-[2px] border border-hairline bg-raised px-2 text-xl" aria-label="圖示">
                          {EMOJIS.map((em) => (
                            <option key={em}>{em}</option>
                          ))}
                        </select>
                        <input value={s.label.zh} onChange={(e) => upd(i, { label: { ...s.label, zh: e.target.value } })} className="input flex-1 min-w-32 font-medium" aria-label="時段名稱" />
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            setDraft((d) => d.filter((_, j) => j !== i))
                            setDirty(true)
                          }}
                        >
                          ✕
                        </Button>
                      </div>
                      <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 text-sm text-soft">
                        <span className="whitespace-nowrap">約</span>
                        <input type="time" value={s.startApprox ?? ''} onChange={(e) => upd(i, { startApprox: e.target.value || undefined })} className="input w-full min-w-0" />
                        <span className="whitespace-nowrap">至</span>
                        <input type="time" value={s.endApprox ?? ''} onChange={(e) => upd(i, { endApprox: e.target.value || undefined })} className="input w-full min-w-0" />
                        <span className="col-span-4 text-xs text-soft">（可以留空）· {count} 樣事項</span>
                      </div>
                      <SlotTasks
                        tasks={tasksFor(date).filter((t) => t.slotId === s.id)}
                        titleOf={(id) => {
                          const tp = tpl(id)
                          return `${tp?.icon ?? ''} ${tp?.title.zh ?? '事項'}`.trim()
                        }}
                        onRemove={(id, name) => {
                          if (confirm(`由呢日移除「${name}」？`)) {
                            removeDayTask(id)
                            toast('已移除呢樣事項')
                          }
                        }}
                        onAdd={() => setAddingSlotId(s.id)}
                      />
                    </li>
                  )
                })}
              </ul>
              {(() => {
                const known = new Set(draft.map((s) => s.id))
                const loose = tasksFor(date).filter((t) => !t.slotId || !known.has(t.slotId))
                return (
                  <div className="rounded-[2px] border border-hairline p-3">
                    <div className="font-medium">未排入時段</div>
                    <SlotTasks
                      tasks={loose}
                      titleOf={(id) => {
                        const tp = tpl(id)
                        return `${tp?.icon ?? ''} ${tp?.title.zh ?? '事項'}`.trim()
                      }}
                      onRemove={(id, name) => {
                        if (confirm(`由呢日移除「${name}」？`)) {
                          removeDayTask(id)
                          toast('已移除呢樣事項')
                        }
                      }}
                      onAdd={() => setAddingSlotId('none')}
                    />
                  </div>
                )
              })()}
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setDraft((d) => [...d, { id: uid('slot'), emoji: '☀️', label: { zh: '新時段' } }])
                  setDirty(true)
                }}
              >
                ＋ 加時段
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={!dirty}
                  onClick={() => {
                    saveSlots(date, draft)
                    setDirty(false)
                    toast('已儲存呢日嘅時段 ✓')
                  }}
                >
                  💾 儲存呢日
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    saveDefaultSlots(draft)
                    setDirty(false)
                    toast('已設為每日預設時段 ✓')
                  }}
                >
                  設為每日預設
                </Button>
                {custom && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      resetSlots(date)
                      toast('已用返預設時段')
                    }}
                  >
                    ↺ 用返預設
                  </Button>
                )}
              </div>
              <p className="text-xs text-soft">v1 用表單改時段；拖曳調時段之後再加。</p>
            </>
          )}
        </Card>

        <Card className="p-4 md:p-5 space-y-3">
          <h2 className="font-semibold text-lg font-serif">{helper.name} 嘅休息日</h2>
          <p className="text-sm text-soft">休息日唔可以派事項、唔會發通知。</p>
          <div className="flex flex-wrap gap-2">
            {WD.map((w, i) => {
              const on = data.household.restDays.includes(i)
              return (
                <button
                  key={i}
                  onClick={() => {
                    setRestDays(on ? data.household.restDays.filter((x) => x !== i) : [...data.household.restDays, i])
                    toast(on ? `已取消星期${w}休息日` : `已設星期${w}做休息日 ✓`)
                  }}
                  className={`h-12 w-12 rounded-[2px] font-semibold border ${on ? 'text-seal border-seal' : 'border-hairline text-soft hover:text-ink'}`}
                  aria-pressed={on}
                >
                  {w}
                </button>
              )
            })}
          </div>
          <p className="text-xs text-soft">之前已排喺休息日嘅事項會保留，但姐姐嗰日會見到休息日提示。</p>
        </Card>
      </div>

      <Sheet
        open={addingSlotId !== null}
        onClose={() => setAddingSlotId(null)}
        title={`加入事項 · ${prettyDate(date)}`}
      >
        <p className="text-sm text-soft mb-3">
          {addingSlotId === 'none'
            ? '會加入「未排入時段」。'
            : `會加入「${draft.find((s) => s.id === addingSlotId)?.emoji ?? ''} ${draft.find((s) => s.id === addingSlotId)?.label.zh ?? '呢個時段'}」。`}
        </p>
        <div className="space-y-2">
          {data.templates.map((tp) => {
            const already = tasksFor(date).some((t) => t.templateId === tp.id)
            return (
              <button
                key={tp.id}
                type="button"
                onClick={() => {
                  addDayTask(date, tp.id, addingSlotId && addingSlotId !== 'none' ? addingSlotId : undefined)
                  setAddingSlotId(null)
                  toast(`已加入「${tp.title.zh}」✓`)
                }}
                className="w-full flex items-center gap-3 rounded-[2px] p-3 border border-hairline hover:bg-paper text-left min-h-14"
              >
                <TaskIcon icon={tp.icon} />
                <span className="flex-1">
                  <span className="font-medium">{tp.title.zh}</span>
                  <span className="block text-xs text-soft">
                    {tp.steps.length} 步{already ? ' · 呢日已經有' : ''}
                  </span>
                </span>
                <span className="text-ink font-semibold">＋</span>
              </button>
            )
          })}
        </div>
      </Sheet>
    </div>
  )
}

function SlotTasks({
  tasks,
  titleOf,
  onRemove,
  onAdd,
  heading = '呢個時段嘅事項',
}: {
  tasks: { id: string; templateId: string; status: string }[]
  titleOf: (templateId: string) => string
  onRemove: (id: string, name: string) => void
  onAdd?: () => void
  heading?: string
}) {
  return (
    <div className="mt-3 border-t border-hairline pt-3">
      <div className="text-xs font-semibold text-soft mb-2">{heading}</div>
      {tasks.length === 0 ? (
        <p className="text-sm text-soft mb-2">未有事項</p>
      ) : (
        <ul className="space-y-2 mb-2">
          {tasks.map((t) => {
            const name = titleOf(t.templateId)
            return (
              <li key={t.id} className="flex items-center gap-2 rounded-[2px] bg-paper px-3 py-2 min-h-12 border border-hairline">
                <span className="flex-1 font-medium">{name}</span>
                {t.status === 'skipped' && <span className="text-xs text-soft">今日唔使做</span>}
                <button
                  type="button"
                  className="min-h-11 rounded-[2px] px-3 text-sm font-semibold text-danger hover:bg-danger/5"
                  onClick={() => onRemove(t.id, name)}
                >
                  移除
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="w-full min-h-11 rounded-[2px] text-sm font-semibold text-ink border border-ink hover:bg-ink/5"
        >
          ＋ 加入事項
        </button>
      )}
    </div>
  )
}
