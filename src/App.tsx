import { useEffect } from 'react'
import { isHelperAccount } from './auth'
import { useAuth } from './AuthProvider'
import { useStore } from './store'
import { go, useRoute } from './router'
import { Auth } from './screens/Auth'
import { JoinInvite } from './screens/JoinInvite'
import { Login } from './screens/Login'
import { EmployerApp } from './screens/employer/EmployerApp'
import { HelperApp } from './screens/helper/HelperApp'
import { HouseLogo } from './components/Logo'
import { Button } from './components/ui'

function SyncBanner() {
  const { syncStatus, syncError, retrySync } = useStore()
  if (syncStatus === 'loading') {
    return (
      <div className="bg-paper border-b border-hairline px-4 py-2 text-sm text-soft text-center">
        正在同步家庭資料…
      </div>
    )
  }
  if (syncStatus === 'offline' || syncStatus === 'error' || (syncError && syncStatus === 'online')) {
    const danger = syncStatus !== 'online'
    return (
      <div className={`border-b px-4 py-2 text-sm text-center ${danger ? 'bg-danger/10 border-danger text-danger' : 'bg-paper border-hairline text-ink'}`} role="status">
        <span>{syncError || '連唔到伺服器，暫時唔可以同步。'}</span>
        {danger && (
          <button type="button" className="ml-3 font-semibold underline underline-offset-2" onClick={() => retrySync()}>
            重試
          </button>
        )}
      </div>
    )
  }
  return null
}

function LoadingScreen() {
  return (
    <div className="min-h-full bg-paper grid place-items-center px-4">
      <div className="text-center">
        <div className="flex justify-center mb-4">
          <HouseLogo size={72} />
        </div>
        <p className="text-soft">正在載入家庭資料…</p>
      </div>
    </div>
  )
}

function ErrorScreen({ message, onRetry, onSignOut }: { message: string; onRetry: () => void; onSignOut: () => void }) {
  return (
    <div className="min-h-full bg-paper grid place-items-center px-4">
      <div className="max-w-md text-center space-y-4">
        <div className="flex justify-center">
          <HouseLogo size={72} />
        </div>
        <h1 className="text-2xl font-bold font-serif">連唔到伺服器</h1>
        <p className="text-soft leading-relaxed">{message}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={onRetry}>重試</Button>
          <Button variant="secondary" onClick={onSignOut}>
            登出
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const route = useRoute()
  const { role, setRole, syncStatus, syncError, retrySync, data } = useStore()
  const { account, signOut } = useAuth()
  const area = route[0]
  const helperLocked = isHelperAccount(account)
  const hasHousehold = data.templates.length > 0 || !!data.household.name

  useEffect(() => {
    if (area === 'join') return
    if (!account) {
      if (area) go('/')
      return
    }
    if (helperLocked) {
      if (role !== 'helper') setRole('helper')
      if (area !== 'h') go('/h/today')
      return
    }
    if (!role && area) go('/')
    else if (role === 'employer' && area !== 'e') go('/e/today')
    else if (role === 'helper' && area !== 'h') go('/h/today')
  }, [account, role, area, helperLocked, setRole])

  if (area === 'join') return <JoinInvite token={route[1] ?? ''} />
  if (!account) return <Auth />
  if (syncStatus === 'error' && !hasHousehold) {
    return <ErrorScreen message={syncError || '家庭資料暫時載入唔到。'} onRetry={retrySync} onSignOut={signOut} />
  }
  if (syncStatus === 'loading' && !hasHousehold) return <LoadingScreen />

  const body = (() => {
    if (helperLocked && (area === 'h' || role === 'helper' || !area)) {
      return <HelperApp route={area === 'h' ? route.slice(1) : []} />
    }
    if (role === 'employer' && area === 'e') return <EmployerApp route={route.slice(1)} />
    if (role === 'helper' && area === 'h') return <HelperApp route={route.slice(1)} />
    return <Login />
  })()

  return (
    <div className="min-h-full flex flex-col">
      <SyncBanner />
      <div className="flex-1 min-h-0">{body}</div>
    </div>
  )
}
