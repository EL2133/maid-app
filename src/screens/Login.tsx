import { useState } from 'react'
import { useAuth } from '../AuthProvider'
import { useStore } from '../store'
import { LANGS, t } from '../i18n'
import { go } from '../router'
import type { Lang } from '../types'
import { HouseLogo } from '../components/Logo'

export function Login() {
  const { employer, helper, setRole, setLang, data, resetDemo } = useStore()
  const { account, signOut } = useAuth()
  const [lang, setL] = useState<Lang>(helper.uiLang)

  function logOut() {
    setRole(null)
    signOut()
    go('/')
  }

  return (
    <div className="min-h-full bg-paper">
      <div className="mx-auto max-w-5xl px-4 py-10 md:py-16">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-4">
            <HouseLogo size={72} />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold font-serif tracking-tight">家務好溝通</h1>
          <p className="mt-3 text-soft text-lg text-balance max-w-xl mx-auto">幫屋企人同工人姐姐講清楚「今日要做咩、點樣做」</p>
          <p className="mt-1 text-sm text-soft">指引同溝通 · 唔係監控 &nbsp;|&nbsp; 家庭：{data.household.name}</p>
          {account && (
            <div className="mt-4 mx-auto flex max-w-xl flex-col items-center gap-2 sm:flex-row sm:justify-center sm:gap-3 text-sm">
              <span className="text-soft">
                已登入：<span className="font-semibold text-ink break-all">{account.email}</span>
              </span>
              <button type="button" onClick={logOut} className="min-h-11 px-4 rounded-[2px] border border-hairline font-semibold text-primary hover:border-primary">
                登出
              </button>
            </div>
          )}
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {/* Employer */}
          <button
            onClick={() => {
              setRole('employer')
              go('/e/today')
            }}
            className="group text-left rounded-[2px] bg-raised p-6 md:p-8 border border-hairline hover:border-ink transition-colors"
          >
            <div className="flex items-center gap-4">
              <span className="text-5xl">{employer.avatar}</span>
              <div>
                <div className="text-sm text-soft font-semibold">僱主 · 屋企人</div>
                <div className="text-2xl font-bold font-serif">{employer.name}</div>
              </div>
            </div>
            <ul className="mt-5 space-y-1.5 text-soft">
              <li>編排今日事項同時段</li>
              <li>每個步驟加示範短片</li>
              <li>睇進度、回覆姐姐嘅問題</li>
            </ul>
            <div className="mt-6 inline-flex min-h-12 items-center rounded-[2px] bg-primary px-5 font-semibold text-white group-hover:bg-[#163E6C]">以僱主身份進入 →</div>
          </button>

          {/* Helper */}
          <div className="rounded-[2px] bg-raised p-6 md:p-8 border border-hairline">
            <div className="flex items-center gap-4">
              <span className="text-5xl">{helper.avatar}</span>
              <div>
                <div className="text-sm text-indigo font-semibold">工人姐姐 · Helper</div>
                <div className="text-2xl font-bold font-serif">{helper.name}</div>
              </div>
            </div>
            <div className="mt-5">
              <div className="text-sm font-semibold text-soft mb-2">{t('chooseLang', lang)}</div>
              <div className="grid grid-cols-2 gap-2">
                {LANGS.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => setL(l.code)}
                    className={`min-h-12 rounded-[2px] px-3 text-left border ${lang === l.code ? 'border-indigo font-semibold text-indigo bg-raised' : 'border-hairline hover:border-ink'}`}
                  >
                    {l.flag} {l.native}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => {
                setLang(helper.id, lang)
                setRole('helper')
                go('/h/today')
              }}
              className="mt-6 w-full md:w-auto min-h-12 rounded-[2px] bg-primary px-5 font-semibold text-white hover:bg-[#163E6C]"
            >
              {t('start', lang)} →
            </button>
          </div>
        </div>

        <div className="mt-10 rounded-[2px] bg-raised border border-hairline p-5 text-sm text-soft space-y-1">
          <div className="font-semibold text-ink">帳戶同家庭資料</div>
          <p>帳戶、邀請同家務資料會儲存在伺服器。僱主電腦同姐姐手機加入同一個家庭之後，改動會同步。</p>
          <p>如果之前只係喺呢部瀏覽器嘅示範版開過帳戶，嗰啲舊帳戶未有搬到伺服器，要用「開戶」重新建立，再邀請姐姐加入。</p>
          <p>呢部裝置會記住登入狀態。重設示範資料只會還原呢個家庭嘅任務同時間表，唔會刪除帳戶。</p>
          <p>工人姐姐用邀請碼或邀請連結加入，唔使開電郵帳戶。邀請 5 分鐘後失效，需要僱主重新整理。</p>
          <p>「用 Google 電郵」只係輸入電郵，唔係 Google 官方登入，伺服器唔會向 Google 驗證呢個電郵。</p>
          <button
            className="mt-2 text-danger underline underline-offset-2 min-h-11"
            onClick={() => {
              if (confirm('重設示範資料？任務同時間表嘅改動會清除，帳戶唔會刪除。')) resetDemo()
            }}
          >
            重設示範資料
          </button>
        </div>
      </div>
    </div>
  )
}
