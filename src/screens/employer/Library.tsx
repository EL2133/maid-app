import { useEffect, useRef, useState } from 'react'
import { ApiError, apiUploadMedia } from '../../api'
import { API_BASE } from '../../config'
import { useAuth } from '../../AuthProvider'
import { useStore } from '../../store'
import { useToast } from '../../toast'
import { Button, Card, Empty, VideoBox, TaskIcon } from '../../components/ui'
import { go } from '../../router'
import { prettyDate, sessionBlobs, uid } from '../../util'
import type { Media, ML, Step, TaskTemplate } from '../../types'

const ICONS = ['🧹', '🧺', '🪟', '🍳', '🍲', '🛁', '🛏️', '🐶', '🌱', '🧽', '🗑️', '👶', '👵', '🛒', '👕', '🍽️']


function sourceInputValue(ml: ML): string {
  if (ml._sourceLang === 'en') return ml.en || ml.zh || ''
  return ml.zh || ''
}

function setSourceInput(ml: ML, value: string) {
  ml.zh = value
  // Re-detect on next save; clear stale English mirror when employer retypes
  delete ml._sourceLang
  if (ml.en && ml._src?.en === 'manual' && /[A-Za-z]/.test(ml.en) && !/[一-鿿]/.test(ml.en)) {
    // keep prior en until save reassigns; no-op
  }
}

export function Library({ selectedId, date }: { selectedId?: string; date: string }) {
  const { data, newTemplate } = useStore()
  const [q, setQ] = useState('')
  const list = data.templates.filter((t) => !q || t.title.zh.includes(q))
  const selected = selectedId ? data.templates.find((t) => t.id === selectedId) : undefined

  // desktop keyboard shortcut: N = new task
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        go(`/e/tasks/${newTemplate()}`)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [newTemplate])

  return (
    <div className="md:grid md:grid-cols-[280px_1fr] lg:grid-cols-[320px_1fr] md:gap-5 items-start">
      {/* list (hidden on phone when a task is open) */}
      <div className={`${selected ? 'hidden md:block' : ''} space-y-3 md:sticky md:top-20`}>
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">任務庫</h1>
          <Button size="sm" onClick={() => go(`/e/tasks/${newTemplate()}`)} title="新事項（快捷鍵 N）">
            ＋ 新事項
          </Button>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 搵事項…" className="w-full min-h-11 rounded-[2px] px-3 border border-hairline bg-raised" />
        <div className="space-y-2">
          {list.map((t) => (
            <button
              key={t.id}
              onClick={() => go(`/e/tasks/${t.id}`)}
              className={`w-full flex items-center gap-3 rounded-[2px] p-3 text-left border min-h-16 ${selectedId === t.id ? 'bg-paper border-ink' : 'bg-raised border-hairline hover:bg-paper'}`}
            >
              <TaskIcon icon={t.icon} size="lg" />
              <span className="flex-1 min-w-0">
                <span className="block font-semibold truncate">{t.title.zh}</span>
                <span className="block text-xs text-soft">
                  {t.steps.length} 步{t.estMinutes ? ` · 約 ${t.estMinutes} 分鐘` : ''}
                </span>
              </span>
              {t.steps.some((s) => s.media) ? <span className="text-xs rounded-[2px] border border-ink text-ink px-2 py-0.5">🎥 有片</span> : <span className="text-xs rounded-[2px] border border-hairline text-soft px-2 py-0.5">未有片</span>}
            </button>
          ))}
        </div>
        <p className="hidden lg:block text-xs text-soft">快捷鍵：N 新事項 · ⌘/Ctrl+S 儲存</p>
      </div>

      <div className={`${selected ? '' : 'hidden md:block'} mt-0`}>
        {selected ? (
          <Editor key={selected.id} initial={selected} date={date} />
        ) : (
          <Empty icon="👈">揀一樣事項嚟編輯，或者按「＋ 新事項」。</Empty>
        )}
      </div>
    </div>
  )
}

function Editor({ initial, date }: { initial: TaskTemplate; date: string }) {
  const { data, saveTemplate, deleteTemplate, addDayTask, tasksFor, isRestDay, slotsFor } = useStore()
  const { toast } = useToast()
  const [d, setD] = useState<TaskTemplate>(() => structuredClone(initial))
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)
  const [showTr, setShowTr] = useState(false)
  const dRef = useRef(d)
  dRef.current = d
  const live = data.templates.find((t) => t.id === initial.id)
  useEffect(() => {
    if (!dirty && live) setD(structuredClone(live))
  }, [live, dirty])

  const set = (fn: (x: TaskTemplate) => void) => {
    setD((prev) => {
      const n = structuredClone(prev)
      fn(n)
      return n
    })
    setDirty(true)
    setSaved(false)
  }
  const save = () => {
    saveTemplate(dRef.current)
    setDirty(false)
    setSaved(true)
    toast(`已儲存「${dRef.current.title.zh || '事項'}」✓`)
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        save()
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const inDay = tasksFor(date).some((t) => t.templateId === d.id)
  const rest = isRestDay(date)

  const moveStep = (i: number, dir: -1 | 1) =>
    set((x) => {
      const j = i + dir
      if (j < 0 || j >= x.steps.length) return
      ;[x.steps[i], x.steps[j]] = [x.steps[j], x.steps[i]]
    })

  return (
    <div className="space-y-4 pb-36 md:pb-0">
      <div className="flex items-center gap-2 md:hidden">
        <Button size="sm" variant="ghost" onClick={() => (!dirty || confirm('未儲存，確定離開？')) && go('/e/tasks')}>
          ‹ 任務庫
        </Button>
      </div>

      <Card className="p-4 md:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {ICONS.map((ic) => (
            <button key={ic} onClick={() => set((x) => void (x.icon = ic))} className={`h-11 w-11 rounded-[2px] text-2xl border ${d.icon === ic ? 'border-ink bg-paper' : 'border-transparent hover:border-hairline'}`}>
              {ic}
            </button>
          ))}
        </div>
        <Field label="事項名稱">
          <input value={sourceInputValue(d.title)} onChange={(e) => set((x) => void setSourceInput(x.title, e.target.value))} className="input text-lg font-semibold" />
        </Field>
        <Field label="簡單講解（可選）">
          <textarea value={sourceInputValue(d.description)} onChange={(e) => set((x) => void setSourceInput(x.description, e.target.value))} rows={2} className="input" placeholder="例如：只抹入面，安全第一（亦可寫英文）" />
        </Field>
        <Field label="大約要幾耐（分鐘，可選）">
          <input type="number" min={0} value={d.estMinutes ?? ''} onChange={(e) => set((x) => void (x.estMinutes = e.target.value ? Number(e.target.value) : undefined))} className="input w-32" />
        </Field>
        <div>
          <button onClick={() => setShowTr((s) => !s)} className="text-sm text-ink font-medium min-h-11">
            🌐 {showTr ? '收埋' : '睇／改'}翻譯（English / Tagalog / Indonesia）
          </button>
          {showTr && (
            <div className="mt-2 space-y-3">
              <div>
                <div className="text-xs font-semibold text-soft mb-1">事項名稱譯文</div>
                <div className="grid gap-2 md:grid-cols-3">
                  {(['en', 'tl', 'id'] as const).map((l) => (
                    <input
                      key={l}
                      value={d.title[l] ?? ''}
                      placeholder={`${l.toUpperCase()}：${d.title.zh}`}
                      onChange={(e) =>
                        set((x) => {
                          x.title[l] = e.target.value
                          x.title._src = { ...(x.title._src || {}), [l]: 'manual' }
                        })
                      }
                      className="input text-sm"
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-soft mb-1">講解譯文</div>
                <div className="grid gap-2 md:grid-cols-3">
                  {(['en', 'tl', 'id'] as const).map((l) => (
                    <input
                      key={l}
                      value={d.description[l] ?? ''}
                      placeholder={`${l.toUpperCase()}：${d.description.zh}`}
                      onChange={(e) =>
                        set((x) => {
                          x.description[l] = e.target.value
                          x.description._src = { ...(x.description._src || {}), [l]: 'manual' }
                        })
                      }
                      className="input text-sm"
                    />
                  ))}
                </div>
              </div>
              <p className="text-xs text-soft">儲存時會自動翻譯：中文 → English / Tagalog / Indonesia；English → 中文 / Tagalog / Indonesia。你仍然可以喺呢度修正；人手改過嘅譯文唔會被蓋走。</p>
            </div>
          )}
        </div>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">步驟（{d.steps.length}）</h2>
        <span className="text-xs text-soft">每步建議 30–60 秒短片</span>
      </div>

      <div className="rounded-[2px] border border-hairline bg-raised p-3 text-sm text-ink">
        🔒 示範片只屬你屋企，用嚟示範步驟，唔係監控。拍攝時請避免拍到樣貌同證件。
      </div>

      <ol className="space-y-3">
        {d.steps.map((s, i) => (
          <StepEditor
            key={s.id}
            step={s}
            index={i}
            total={d.steps.length}
            onText={(v) => set((x) => void setSourceInput(x.steps[i].text, v))}
            onTr={(l, v) =>
              set((x) => {
                x.steps[i].text[l] = v
                x.steps[i].text._src = { ...(x.steps[i].text._src || {}), [l]: 'manual' }
              })
            }
            showTr={showTr}
            onMedia={(m) => set((x) => void (x.steps[i].media = m))}
            onUp={() => moveStep(i, -1)}
            onDown={() => moveStep(i, 1)}
            onDelete={() => set((x) => void x.steps.splice(i, 1))}
          />
        ))}
      </ol>
      <Button variant="secondary" className="w-full" onClick={() => set((x) => void x.steps.push({ id: uid('st'), text: { zh: '' } }))}>
        ＋ 加一步
      </Button>

      {/* action bar: sticky bottom on phone */}
      <div className="fixed md:static bottom-20 inset-x-0 z-30 border-t md:border-0 border-hairline bg-paper md:bg-transparent p-3 md:p-0 flex flex-wrap gap-2 items-center safe-bottom">
        <Button onClick={save} disabled={!dirty} className="flex-1 md:flex-none">
          {dirty ? '💾 儲存' : saved ? '已儲存 ✓' : '已儲存'}
        </Button>
        {!rest && !inDay && (
          <Button
            variant="secondary"
            className="flex-1 md:flex-none"
            onClick={() => {
              saveTemplate(dRef.current)
              setDirty(false)
              setSaved(true)
              addDayTask(date, d.id, slotsFor(date)[0]?.id)
              toast(`已儲存並加入 ${prettyDate(date)} ✓`)
            }}
          >
            ＋ 加入 {prettyDate(date)}
          </Button>
        )}
        {inDay && <span className="text-sm text-ink px-2">✓ 已喺 {prettyDate(date)} 嘅清單</span>}
        <Button
          variant="danger"
          className="md:ml-auto"
          onClick={() => {
            if (confirm(`刪除「${d.title.zh}」？相關嘅每日事項都會移除。`)) {
              const name = d.title.zh
              deleteTemplate(d.id)
              toast(`已刪除「${name}」`)
              go('/e/tasks')
            }
          }}
        >
          刪除
        </Button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-soft mb-1">{label}</span>
      {children}
    </label>
  )
}

function StepEditor(p: {
  step: Step
  index: number
  total: number
  showTr: boolean
  onText: (v: string) => void
  onTr: (l: 'en' | 'tl' | 'id', v: string) => void
  onMedia: (m: Media | undefined) => void
  onUp: () => void
  onDown: () => void
  onDelete: () => void
}) {
  const { step: s, index: i } = p
  const [mode, setMode] = useState<'url' | 'upload'>(s.media?.kind ?? 'url')
  const [url, setUrl] = useState(s.media?.kind === 'url' ? s.media.url ?? '' : '')
  const { token } = useAuth()
  const [progress, setProgress] = useState<number | null>(null)
  const [warn, setWarn] = useState('')

  const onFile = (f: File | undefined) => {
    if (!f) return
    setWarn('')
    if (f.size > 80 * 1024 * 1024) {
      setWarn('影片太大，請壓縮或分段（上限約 80 MB）')
      return
    }
    const key = uid('blob')
    const obj = URL.createObjectURL(f)
    sessionBlobs.set(key, obj)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => {
      if (v.duration > 120) setWarn(`片長約 ${Math.round(v.duration)} 秒，建議每步 30–60 秒（上限 2 分鐘）。可以分開幾步。`)
      else if (v.duration > 60) setWarn(`片長約 ${Math.round(v.duration)} 秒，建議 60 秒內會易睇啲。`)
    }
    v.src = obj
    if (!token) {
      setWarn('請先登入再上傳影片')
      return
    }
    setProgress(0)
    void (async () => {
      try {
        const uploaded = await apiUploadMedia(token, f, (pct) => setProgress(pct))
        setProgress(null)
        const url = uploaded.url.startsWith('http') ? uploaded.url : `${API_BASE}${uploaded.url}`
        p.onMedia({ kind: 'upload', fileName: uploaded.fileName || f.name, sizeKB: uploaded.sizeKB, url, localKey: key })
      } catch (e) {
        setProgress(null)
        setWarn(e instanceof ApiError ? e.message : '上傳失敗，請檢查網絡後再試')
      }
    })()
  }

  return (
    <li>
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="h-8 w-8 rounded-[2px] border border-ink text-ink grid place-items-center font-serif font-bold text-sm">{i + 1}</span>
          <span className="font-semibold flex-1">第 {i + 1} 步</span>
          <Button size="sm" variant="ghost" onClick={p.onUp} disabled={i === 0} aria-label="上移">
            ↑
          </Button>
          <Button size="sm" variant="ghost" onClick={p.onDown} disabled={i === p.total - 1} aria-label="下移">
            ↓
          </Button>
          <Button size="sm" variant="danger" onClick={p.onDelete} aria-label="刪除步驟">
            ✕
          </Button>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <textarea value={sourceInputValue(s.text)} onChange={(e) => p.onText(e.target.value)} rows={3} className="input" placeholder="呢步要做咩？短短一兩句就得（亦可寫英文）" />
            {p.showTr &&
              (['en', 'tl', 'id'] as const).map((l) => (
                <input key={l} value={s.text[l] ?? ''} onChange={(e) => p.onTr(l, e.target.value)} placeholder={`${l.toUpperCase()} 譯文`} className="input text-sm" />
              ))}
            <div className="flex gap-1 rounded-[2px] bg-paper border border-hairline p-1 w-fit">
              {(['url', 'upload'] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)} className={`min-h-11 rounded-[2px] px-3 text-sm font-medium ${mode === m ? 'bg-raised text-ink border border-ink' : 'text-soft'}`}>
                  {m === 'url' ? '🔗 貼連結' : '📤 錄影／上傳'}
                </button>
              ))}
            </div>
            {mode === 'url' ? (
              <div className="flex gap-2">
                <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="YouTube／影片連結 (https://…)" className="input text-sm" />
                <Button size="sm" variant="secondary" className="shrink-0 min-h-11" onClick={() => p.onMedia(url.trim() ? { kind: 'url', url: url.trim() } : undefined)}>
                  套用
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="grid gap-2 sm:grid-cols-2 flex-1 min-w-[12rem]">
                    <label className="flex items-center justify-center gap-2 min-h-12 rounded-[2px] border border-dashed border-hairline px-3 text-sm text-ink cursor-pointer hover:bg-paper">
                      🎥 即時錄影
                      <input type="file" accept="video/*" capture="environment" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.currentTarget.value = '' }} />
                    </label>
                    <label className="flex items-center justify-center gap-2 min-h-12 rounded-[2px] border border-dashed border-hairline px-3 text-sm text-ink cursor-pointer hover:bg-paper">
                      從相簿上載
                      <input type="file" accept="video/*" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.currentTarget.value = '' }} />
                    </label>
                  </div>
                  <p className="text-xs text-soft shrink-0">App 建議嘅每步 30–60 秒短片</p>
                </div>
                <p className="text-xs text-soft">手機同 iPad：「即時錄影」會開相機；「從相簿上載」會開相簿揀已拍好嘅片。影片會上傳到伺服器，姐姐喺另一部裝置都可以睇。每段上限約 80 MB，建議 30–60 秒。</p>
              </div>
            )}
            {progress !== null && (
              <div>
                <div className="text-xs text-soft mb-1">上傳中… {Math.round(progress)}%</div>
                <div className="meter">
                  <div className="meter-fill" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
            {warn && <div className="text-xs text-danger">⚠️ {warn}</div>}
          </div>
          <div>
            <VideoBox media={s.media} compact />
            {s.media && (
              <button className="mt-1 text-xs text-danger min-h-11" onClick={() => p.onMedia(undefined)}>
                移除片段
              </button>
            )}
          </div>
        </div>
      </Card>
    </li>
  )
}
