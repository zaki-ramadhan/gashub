import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '@lib/supabase'
import { checkAllowedAccount, getActiveSession, signOutUser } from '@services/authService'

export function useAuthSession() {
  const [rawSession, setRawSession] = useState(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    let active = true

    getActiveSession()
      .then((current) => {
        if (active) {
          setRawSession(current)
          setSessionReady(true)
        }
      })
      .catch(() => {
        if (active) {
          setRawSession(null)
          setSessionReady(true)
        }
      })

    if (!isSupabaseConfigured || !supabase) {
      return undefined
    }

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setRawSession(nextSession)
        setSessionReady(true)
      }
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!sessionReady) return undefined
    let active = true

    if (!rawSession) {
      setSession(null)
      setLoading(false)
      return undefined
    }

    setLoading(true)
    const email = rawSession.user?.email

    checkAllowedAccount(email)
      .then(async ({ allowed, error }) => {
        if (!active) return
        if (error) {
          setSession(null)
          setAuthError('Gagal memeriksa izin akun. Silakan coba beberapa saat lagi.')
          setLoading(false)
          return
        }
        if (!allowed) {
          await signOutUser().catch(() => {})
          if (!active) return
          setSession(null)
          setAuthError(`Akun Google (${email || '-'}) tidak terdaftar sebagai pengelola GasHub.`)
          setLoading(false)
          return
        }
        setAuthError('')
        setSession(rawSession)
        setLoading(false)
      })
      .catch(() => {
        if (active) {
          setSession(null)
          setAuthError('Gagal memeriksa izin akun. Silakan coba lagi.')
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [rawSession, sessionReady])

  return { session, loading, authError }
}
