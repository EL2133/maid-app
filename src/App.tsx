import { useEffect } from 'react'
import { useAuth } from './AuthProvider'
import { useStore } from './store'
import { go, useRoute } from './router'
import { Auth } from './screens/Auth'
import { Login } from './screens/Login'
import { EmployerApp } from './screens/employer/EmployerApp'
import { HelperApp } from './screens/helper/HelperApp'

export default function App() {
  const route = useRoute()
  const { role } = useStore()
  const { account } = useAuth()
  const area = route[0]

  useEffect(() => {
    if (!account) {
      if (area) go('/')
      return
    }
    // deep links work on any device; redirect to the right area for the chosen demo role
    if (!role && area) go('/')
    else if (role === 'employer' && area !== 'e') go('/e/today')
    else if (role === 'helper' && area !== 'h') go('/h/today')
  }, [account, role, area])

  if (!account) return <Auth />
  if (role === 'employer' && area === 'e') return <EmployerApp route={route.slice(1)} />
  if (role === 'helper' && area === 'h') return <HelperApp route={route.slice(1)} />
  return <Login />
}
