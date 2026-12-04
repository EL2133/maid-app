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

export default function App() {
  const route = useRoute()
  const { role, setRole } = useStore()
  const { account } = useAuth()
  const area = route[0]
  const helperLocked = isHelperAccount(account)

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
  if (helperLocked && (area === 'h' || role === 'helper' || !area)) {
    return <HelperApp route={area === 'h' ? route.slice(1) : []} />
  }
  if (role === 'employer' && area === 'e') return <EmployerApp route={route.slice(1)} />
  if (role === 'helper' && area === 'h') return <HelperApp route={route.slice(1)} />
  return <Login />
}
