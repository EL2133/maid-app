import { useState } from 'react'
import { isHelperAccount } from '../../auth'
import { useAuth } from '../../AuthProvider'
import { useStore } from '../../store'
import { Button, Card } from '../../components/ui'
import { LANGS, REASONS, STATUS, t } from '../../i18n'
import { HelperReplyBody } from '../../components/HelperReplyBody'
import { go } from '../../router'
import { FONT_SIZES, tr } from '../../util'
import { ProblemSheet } from './ProblemSheet'

export function HelperMe({ font, setFont }: { font: number; setFont: (n: number) => void }) {
  const { data, helper, employer, setLang, setRole, setReportStatus, tpl } = useStore()
  const { account, signOut } = useAuth()
  const lang = helper.uiLang
  const [tell, setTell] = useState(false)

  return (
    <div className="space-y-5 max-w-3xl">
      <Card className="p-5 flex items-center gap-4">
        <span className="text-5xl">{helper.avatar}</span>
        <div>
          <div className="text-2xl font-bold">{helper.name}</div>
          <div className="text-soft">{data.household.name}</div>
          {account && (
            <div className="text-sm text-soft mt-1">
              {isHelperAccount(account)
                ? t('helperJoined', lang)
                : t('signedInAs', lang, { name: account.displayName || account.email })}
            </div>
          )}
        </div>
      </Card>

      <Button size="lg" variant="warn" className="w-full" onClick={() => setTell(true)}>
        {t('tellEmployer', lang)}
      </Button>

      <Card className="p-5 space-y-3">
        <h2 className="font-semibold text-lg">{t('language', lang)}</h2>
        <div className="grid grid-cols-2 gap-2">
          {LANGS.map((l) => (
            <button key={l.code} onClick={() => setLang(helper.id, l.code)} className={`min-h-14 rounded-[2px] px-3 text-left border ${lang === l.code ? 'border-indigo font-semibold text-indigo' : 'border-hairline hover:border-ink'}`}>
              {l.flag} {l.native}
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="font-semibold text-lg">{t('fontSize', lang)}</h2>
        <div className="flex gap-2">
          {FONT_SIZES.map((f, i) => (
            <button key={f} onClick={() => setFont(f)} className={`flex-1 min-h-14 rounded-[2px] border font-bold ${font === f ? 'border-indigo text-indigo' : 'border-hairline'}`} style={{ fontSize: 14 + i * 4 }}>
              A
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="font-semibold text-lg">{t('myReports', lang)}</h2>
        {data.reports.length === 0 && <p className="text-soft">—</p>}
        <ul className="space-y-2">
          {data.reports.map((r) => {
            const task = r.dayTaskId ? data.dayTasks.find((x) => x.id === r.dayTaskId) : undefined
            const tp = task ? tpl(task.templateId) : undefined
            return (
              <li key={r.id} className="rounded-[2px] border border-hairline p-3">
                <div className="font-medium">
                  {REASONS[r.reason].icon} {REASONS[r.reason].label[lang]} · {tp ? `${tp.icon} ${tr(tp.title, lang).text}` : t('general', lang)}
                </div>
                {r.text && <div className="text-soft">「{r.text}」</div>}
                {r.status === 'open' && (
                  <div className="mt-1 flex items-center gap-2 text-sm text-soft">
                    ⏳ {t('waitingReply', lang)}
                    <Button size="sm" variant="ghost" onClick={() => setReportStatus(r.id, 'withdrawn')}>
                      {t('withdraw', lang)}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setReportStatus(r.id, 'resolved')}>
                      {t('markResolved', lang)}
                    </Button>
                  </div>
                )}
                {r.reply && (
                  <div className="mt-1 text-sm rounded-[2px] bg-paper border border-hairline p-2">
                    <div className="font-semibold text-indigo mb-1">{t('replied', lang, { name: employer.name })}</div>
                    <HelperReplyBody reply={r.reply} lang={lang} />
                  </div>
                )}
                {r.status === 'resolved' && <div className="mt-1 text-xs text-ink">{t('markResolved', lang)}</div>}
                {r.status === 'withdrawn' && <div className="mt-1 text-xs text-soft">{t('withdraw', lang)} ✓</div>}
              </li>
            )
          })}
        </ul>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="font-semibold text-lg">{t('whatSee', lang)}</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-[2px] border border-hairline bg-raised p-3">
            <div className="font-semibold text-ink mb-1">{t('canSee', lang)}</div>
            <ul className="space-y-1 text-ink">
              <li>• {t('see1', lang)}</li>
              <li>• {t('see2', lang)}</li>
              <li>• {t('see3', lang)}</li>
            </ul>
            <div className="mt-2 flex flex-wrap gap-1">
              {(['todo', 'doing', 'done', 'problem'] as const).map((s) => (
                <span key={s} className={`text-xs rounded-[2px] px-2 py-0.5 border ${STATUS[s].cls}`}>
                  {STATUS[s].icon} {STATUS[s].label[lang]}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-[2px] border border-hairline bg-paper p-3">
            <div className="font-semibold text-ink mb-1">{t('cannotSee', lang)}</div>
            <ul className="space-y-1 text-ink">
              <li>• {t('nosee1', lang)}</li>
              <li>• {t('nosee2', lang)}</li>
              <li>• {t('nosee3', lang)}</li>
            </ul>
          </div>
        </div>
      </Card>

      {!isHelperAccount(account) && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => {
            setRole(null)
            go('/')
          }}
        >
          🔄 {t('switchRole', lang)}
        </Button>
      )}
      <Button
        variant="secondary"
        className="w-full"
        onClick={() => {
          setRole(null)
          signOut()
          go('/')
        }}
      >
        {t('signOut', lang)}
      </Button>
      <ProblemSheet open={tell} onClose={() => setTell(false)} />
    </div>
  )
}
