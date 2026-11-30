import { useEffect, useState } from 'react'
import { NotFoundPage } from '@components/feedback/NotFoundPage'
import { PageSkeleton } from '@components/feedback/PageSkeleton'
import { ToastProvider } from '@components/feedback/ToastContext'
import { LoginView } from '@features/auth/LoginView'
import { useAuthSession } from '@features/auth/useAuthSession'
import { DashboardView } from '@features/dashboard/DashboardView'
import { queryClient } from '@lib/queryClient'
import { QueryClientProvider } from '@tanstack/react-query'

function AppRouter() {
  const [pathname, setPathname] = useState(() => window.location.pathname)
  const { session, loading, authError } = useAuthSession()

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = (targetPath) => {
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath)
      setPathname(targetPath)
    }
  }

  if (loading) {
    return <PageSkeleton />
  }

  if (pathname !== '/' && pathname !== '/masuk') {
    return <NotFoundPage onBackHome={() => navigate('/')} />
  }

  if (!session) {
    return <LoginView authError={authError} />
  }

  return <DashboardView />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AppRouter />
      </ToastProvider>
    </QueryClientProvider>
  )
}
