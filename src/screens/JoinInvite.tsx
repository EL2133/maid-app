import { useMemo, useState } from 'react'
import { HouseLogo } from '../components/Logo'
import { Button } from '../components/ui'
import { useAuth } from '../AuthProvider'
import { findAccountById, isHelperAccount } from '../auth'
import { LANGS, t } from '../i18n'
import { lookupByToken } from '../invite'
import { go } from '../router'
import { useStore } from '../store'
import type { Lang } from '../types'

export function JoinInvite({ token }: { token: string }) {
  const { account, joinHelper } = useAuth()
  const { helper, setLang, setRole } = useStore()
  const alreadyHelper = isHelperAccount(account)
  const lookup = useMemo(() => lookupByToken(token), [token])
  const [lang, setL] = useState<Lang>('en')
  const [chosen, setChosen] = useState(false)

  if (!lookup.ok) {
    const key = lookup.reason === 'expired' ? 'inviteExpired' : 'inviteInvalid'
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
            <p className="font-semibold text-danger">{t(key, lang)}</p>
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

  const invite = lookup.invite

  function enterHelper() {
    const helperAccount = findAccountById(invite.helperAccountId)
    if (!helperAccount) return
    setLang(helper.id, lang)
    joinHelper(helperAccount)
    setRole('helper')
    go('/h/today')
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
          <Button className="w-full" size="lg" disabled={!chosen} onClick={enterHelper}>
            {t('continueToToday', lang)} →
          </Button>
        </div>
      </div>
    </div>
  )
}
