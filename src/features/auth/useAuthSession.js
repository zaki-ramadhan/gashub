import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '@lib/supabase'
import { checkAllowedAccount, getActiveSession, signOutUser } from '@services/authService'

export function useAuthSession() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    let active = true

    const verifyAndSetSession = async (nextSession) => {
      if (!nextSession) {
        if (active) {
          setSession(null)
          setLoading(false)
        }
        return
      }

      const email = nextSession.user?.email
      const allowed = await checkAllowedAccount(email)

      if (!allowed) {
        await signOutUser().catch(() => {})
        if (active) {
          setSession(null)
          setAuthError('Akun Google ini tidak terdaftar sebagai pengelola GasHub.')
          setLoading(false)
        }
        return
      }

      if (active) {
        setAuthError('')
        setSession(nextSession)
        setLoading(false)
      }
    }

    getActiveSession()
      .then(verifyAndSetSession)
      .catch(() => {
        if (active) {
          setSession(null)
          setLoading(false)
        }
      })

    if (!isSupabaseConfigured || !supabase) {
      return undefined
    }

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      verifyAndSetSession(nextSession)
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  return { session, loading, authError }
}
