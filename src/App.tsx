import { useEffect } from 'react'
import { useStore } from './store'
import { go, useRoute } from './router'
import { Login } from './screens/Login'
import { EmployerApp } from './screens/employer/EmployerApp'
import { HelperApp } from './screens/helper/HelperApp'

export default function App() {
  const route = useRoute()
  const { role } = useStore()
  const area = route[0]

  useEffect(() => {
    // deep links work on any device; redirect to the right area for the chosen demo role
    if (!role && area) go('/')
    else if (role === 'employer' && area !== 'e') go('/e/today')
    else if (role === 'helper' && area !== 'h') go('/h/today')
  }, [role, area])

  if (role === 'employer' && area === 'e') return <EmployerApp route={route.slice(1)} />
  if (role === 'helper' && area === 'h') return <HelperApp route={route.slice(1)} />
  return <Login />
}
