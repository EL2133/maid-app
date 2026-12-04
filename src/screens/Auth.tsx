import { useEffect, useState, type FormEvent } from 'react'
import { HouseLogo } from '../components/Logo'
import { Button } from '../components/ui'
import {
  type Account,
  signInWithGoogleEmail,
  signInWithPassword,
  signUpWithGoogleEmail,
  signUpWithPassword,
} from '../auth'
import { AUTH_NOTICE_KEY, useAuth } from '../AuthProvider'
import { LANGS, t } from '../i18n'
import { ApiError, apiLookupCode } from '../api'
import { formatCode, normalizeCode } from '../invite'
import { go } from '../router'
import type { Lang } from '../types'

type Mode = 'login' | 'signup'

function InviteCodeCard() {
  const [lang, setLang] = useState<Lang>('en')
  const [code, setCode] = useState('')
  const [error, setError] = useState<'expired' | 'invalid' | 'rate_limited' | 'network' | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const result = await apiLookupCode(code)
      go(`/join/${result.token}`)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.reason === 'expired' || err.status === 410) setError('expired')
        else if (err.reason === 'rate_limited' || err.status === 429) setError('rate_limited')
        else if (err.status === 0) setError('network')
        else setError('invalid')
      } else setError('network')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-[2px] bg-raised border border-hairline p-5 md:p-6 mb-5">
      <h2 className="font-semibold text-ink text-lg">{t('joinWithCode', lang)}</h2>
      <p className="text-sm text-soft mt-1">{t('inviteCodeHint', lang)}</p>
      <div className="grid grid-cols-2 gap-2 mt-3 mb-4">
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => setLang(l.code)}
            className={`min-h-11 rounded-[2px] px-3 text-left border text-sm ${lang === l.code ? 'border-indigo font-semibold text-indigo' : 'border-hairline hover:border-ink'}`}
          >
            {l.flag} {l.native}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block">
          <span className="text-sm font-semibold text-soft">{t('inviteCode', lang)}</span>
          <input
            className="input mt-1 font-mono tracking-[0.35em] text-center text-xl font-bold"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={7}
            placeholder="000 000"
            value={formatCode(code)}
            onChange={(e) => {
              setCode(normalizeCode(e.target.value))
              setError(null)
            }}
            aria-invalid={error ? true : undefined}
          />
        </label>
        {error && (
          <p className="text-sm text-danger leading-relaxed" role="alert">
            {t(error === 'expired' ? 'inviteExpired' : error === 'rate_limited' ? 'inviteRateLimited' : error === 'network' ? 'inviteNetwork' : 'inviteInvalid', lang)}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={busy || normalizeCode(code).length !== 6}>
          {t('join', lang)}
        </Button>
      </form>
    </div>
  )
}


export function Auth() {
  const { setAccount } = useAuth()
  const [notice, setNotice] = useState<string | null>(() => {
    try {
      const msg = sessionStorage.getItem(AUTH_NOTICE_KEY)
      if (msg) sessionStorage.removeItem(AUTH_NOTICE_KEY)
      return msg
    } catch {
      return null
    }
  })
  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => setNotice(null), 8000)
    return () => window.clearTimeout(id)
  }, [notice])
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [googleOpen, setGoogleOpen] = useState(false)
  const [googleEmail, setGoogleEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const isLogin = mode === 'login'

  function switchMode(next: Mode) {
    setMode(next)
    setError(null)
    setPassword('')
    setConfirm('')
    setGoogleOpen(false)
    setGoogleEmail('')
  }

  function succeed(account: Account) {
    setError(null)
    setAccount(account)
    go('/')
  }

  async function onPasswordSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const result = isLogin
        ? await signInWithPassword({ email, password })
        : await signUpWithPassword({ email, password, confirmPassword: confirm, displayName })
      if (!result.ok) setError(result.error)
      else succeed(result.account)
    } finally {
      setBusy(false)
    }
  }

  async function onGoogleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const result = isLogin ? await signInWithGoogleEmail(googleEmail) : await signUpWithGoogleEmail(googleEmail)
      if (!result.ok) setError(result.error)
      else succeed(result.account)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-full bg-paper">
      <div className="mx-auto max-w-md px-4 py-10 md:py-16">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <HouseLogo size={72} />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold font-serif tracking-tight">家務好溝通</h1>
          <p className="mt-3 text-soft text-lg text-balance">僱主登入或開戶；工人姐姐用邀請碼或邀請連結加入</p>
        </div>

        {notice && (
          <p className="mb-5 rounded-[2px] border border-danger bg-raised px-4 py-3 text-sm text-danger leading-relaxed" role="status">
            {notice}
          </p>
        )}

        <InviteCodeCard />

        <div className="rounded-[2px] bg-raised border border-hairline p-5 md:p-6">
          <p className="text-sm text-soft mb-4">僱主請用下面嘅電郵登入或開戶。工人姐姐用上面嘅邀請碼或邀請連結即可。</p>
          <div className="grid grid-cols-2 gap-2 mb-6" role="tablist" aria-label="登入或開戶">
            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              onClick={() => switchMode('login')}
              className={`min-h-12 rounded-[2px] px-3 font-semibold border ${
                isLogin ? 'border-primary bg-primary text-white' : 'border-hairline text-ink hover:border-ink'
              }`}
            >
              登入
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              onClick={() => switchMode('signup')}
              className={`min-h-12 rounded-[2px] px-3 font-semibold border ${
                !isLogin ? 'border-primary bg-primary text-white' : 'border-hairline text-ink hover:border-ink'
              }`}
            >
              開戶
            </button>
          </div>

          <section className="space-y-3">
            <h2 className="font-semibold text-ink">用 Google 電郵</h2>
            {!googleOpen ? (
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setError(null)
                  setGoogleOpen(true)
                }}
              >
                {isLogin ? '用 Google 電郵登入' : '用 Google 電郵開戶'}
              </Button>
            ) : (
              <form onSubmit={onGoogleSubmit} className="space-y-3 rounded-[2px] border border-hairline bg-paper p-4">
                <label className="block">
                  <span className="text-sm font-semibold text-soft">Google 電郵</span>
                  <input
                    className="input mt-1"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@gmail.com"
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    autoFocus
                    required
                  />
                </label>
                <Button type="submit" className="w-full" disabled={busy}>
                  {isLogin ? '用呢個電郵登入' : '用呢個電郵開戶'}
                </Button>
              </form>
            )}
            <p className="text-xs text-soft leading-relaxed">呢個唔係 Google 官方登入。你輸入嘅電郵唔會向 Google 驗證，只係用嚟開或開啟呢個帳戶。</p>
          </section>

          <div className="my-6 flex items-center gap-3 text-xs text-soft">
            <span className="h-px flex-1 bg-hairline" />
            一般方式
            <span className="h-px flex-1 bg-hairline" />
          </div>

          <form onSubmit={onPasswordSubmit} className="space-y-3">
            <label className="block">
              <span className="text-sm font-semibold text-soft">電郵</span>
              <input
                className="input mt-1"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-soft">密碼</span>
              <input
                className="input mt-1"
                type="password"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                placeholder={isLogin ? '輸入密碼' : '至少 6 個字'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            {!isLogin && (
              <>
                <label className="block">
                  <span className="text-sm font-semibold text-soft">確認密碼</span>
                  <input
                    className="input mt-1"
                    type="password"
                    autoComplete="new-password"
                    placeholder="再輸入一次密碼"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-semibold text-soft">
                    稱呼 <span className="font-normal">（可選）</span>
                  </span>
                  <input
                    className="input mt-1"
                    type="text"
                    autoComplete="nickname"
                    placeholder="例如 Ethan"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </label>
              </>
            )}
            {error && (
              <p className="text-sm text-danger leading-relaxed" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {isLogin ? '登入' : '開戶'}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-soft leading-relaxed text-balance">
          帳戶保存在伺服器，呢部裝置會記住登入狀態。重新整理之後仍然保持登入。如果之前只係喺呢部瀏覽器嘅示範版開過帳戶，嗰啲舊帳戶而家要用「開戶」重新建立。
        </p>
      </div>
    </div>
  )
}
