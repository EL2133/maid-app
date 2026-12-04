import { useEffect, useState } from 'react'
import { HouseLogo } from '../components/Logo'
import { Button } from '../components/ui'
import { ApiError, apiJoinToken, apiLookupToken } from '../api'
import { useAuth } from '../AuthProvider'
import { isHelperAccount } from '../auth'
import { LANGS, t } from '../i18n'
import { go } from '../router'
import { useStore } from '../store'
import type { Lang } from '../types'

type LookupState = 'checking' | 'ok' | 'invalid' | 'expired' | 'rate_limited' | 'network'

export function JoinInvite({ token }: { token: string }) {
  const { account, joinHelper } = useAuth()
  const { setRole } = useStore()
  const alreadyHelper = isHelperAccount(account)
  const [lookup, setLookup] = useState<LookupState>('checking')
  const [lang, setL] = useState<Lang>('en')
  const [chosen, setChosen] = useState(false)
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState<LookupState | null>(null)

  useEffect(() => {
    let cancelled = false
    setLookup('checking')
    void (async () => {
      try {
        await apiLookupToken(token)
        if (!cancelled) setLookup('ok')
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError) {
          if (err.reason === 'expired' || err.status === 410) setLookup('expired')
          else if (err.reason === 'rate_limited' || err.status === 429) setLookup('rate_limited')
          else if (err.status === 0) setLookup('network')
          else setLookup('invalid')
        } else setLookup('network')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token])

  const errorKey =
    lookup === 'expired' || joinError === 'expired'
      ? 'inviteExpired'
      : lookup === 'rate_limited' || joinError === 'rate_limited'
        ? 'inviteRateLimited'
        : lookup === 'network' || joinError === 'network'
          ? 'inviteNetwork'
          : 'inviteInvalid'

  if (lookup === 'checking') {
    return (
      <div className="min-h-full bg-paper">
        <div className="mx-auto max-w-md px-4 py-10 md:py-16 text-center">
          <div className="flex justify-center mb-4">
            <HouseLogo size={72} />
          </div>
          <h1 className="text-3xl font-bold font-serif tracking-tight">家務好溝通</h1>
          <p className="mt-6 text-soft">{t('inviteChecking', lang)}</p>
        </div>
      </div>
    )
  }

  if (lookup !== 'ok') {
    return (
      <div className="min-h-full bg-paper">
        <div className="mx-auto max-w-md px-4 py-10 md:py-16">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <HouseLogo size={72} />
            </div>
            <h1 className="text-3xl font-bold font-serif tracking-tight">家務好溝通</h1>
          </div>
          <div className="rounded-[2px] bg-raised border border-danger p-5 md:p-6 space-y-4" role="alert">
            <p className="font-semibold text-danger">{t(errorKey, lang)}</p>
            <div className="grid grid-cols-2 gap-2">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setL(l.code)}
                  className={`min-h-11 rounded-[2px] px-3 text-left border text-sm ${lang === l.code ? 'border-indigo font-semibold text-indigo' : 'border-hairline'}`}
                >
                  {l.flag} {l.native}
                </button>
              ))}
            </div>
            {alreadyHelper ? (
              <Button className="w-full" onClick={() => go('/h/today')}>
                {t('backToHelperToday', lang)}
              </Button>
            ) : (
              <Button className="w-full" variant="secondary" onClick={() => go('/')}>
                {t('backToSignIn', lang)}
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  async function enterHelper() {
    setJoinError(null)
    setJoining(true)
    try {
      const res = await apiJoinToken(token, lang)
      joinHelper(res.account, res.token)
      setRole('helper')
      go('/h/today')
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.reason === 'expired' || err.status === 410) setJoinError('expired')
        else if (err.reason === 'rate_limited' || err.status === 429) setJoinError('rate_limited')
        else if (err.status === 0) setJoinError('network')
        else setJoinError('invalid')
      } else setJoinError('network')
    } finally {
      setJoining(false)
    }
  }

  return (
    <div className="min-h-full bg-paper">
      <div className="mx-auto max-w-md px-4 py-10 md:py-16">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <HouseLogo size={72} />
          </div>
          <h1 className="text-3xl font-bold font-serif tracking-tight">家務好溝通</h1>
          <p className="mt-3 text-lg font-semibold">{t('chooseLang', lang)}</p>
          <p className="mt-1 text-soft text-balance">{t('chooseLangSub', lang)}</p>
        </div>
        <div className="rounded-[2px] bg-raised border border-hairline p-5 md:p-6 space-y-4">
          <div className="grid grid-cols-1 gap-2">
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => {
                  setL(l.code)
                  setChosen(true)
                }}
                className={`min-h-14 rounded-[2px] px-4 text-left border text-lg ${lang === l.code && chosen ? 'border-indigo font-semibold text-indigo bg-paper' : 'border-hairline hover:border-ink'}`}
              >
                {l.flag} {l.native}
              </button>
            ))}
          </div>
          {joinError && (
            <p className="text-sm text-danger leading-relaxed" role="alert">
              {t(errorKey, lang)}
            </p>
          )}
          <Button className="w-full" size="lg" disabled={!chosen || joining} onClick={() => void enterHelper()}>
            {t('continueToToday', lang)} →
          </Button>
        </div>
      </div>
    </div>
  )
}
