import { useEffect, useRef, useState } from 'react'
import { useToast } from '@components/feedback/ToastContext'
import { isSupabaseConfigured } from '@lib/supabase'
import { Turnstile } from '@marsidev/react-turnstile'
import { signInWithGoogleIdToken } from '@services/authService'

const TURNSTILE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

async function generateNoncePair() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  const rawNonce = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  const encoded = new TextEncoder().encode(rawNonce)
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded)
  const hashedNonce = Array.from(new Uint8Array(hashBuffer), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
  return { rawNonce, hashedNonce }
}

export function LoginView({ authError = '' }) {
  const toast = useToast()
  const [turnstileVerified, setTurnstileVerified] = useState(!TURNSTILE_KEY)
  const [verifyingTurnstile, setVerifyingTurnstile] = useState(false)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const buttonContainerRef = useRef(null)

  const displayError = formError || authError
  const canRenderGoogle = isSupabaseConfigured && Boolean(GOOGLE_CLIENT_ID) && turnstileVerified

  const handleTurnstileSuccess = async (token) => {
    setFormError('')
    setVerifyingTurnstile(true)
    try {
      const res = await fetch('/api/verify-turnstile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })

      // Local Vite dev server does not run Cloudflare Pages Functions
      if (res.status === 404 && window.location.hostname === 'localhost') {
        setTurnstileVerified(true)
        return
      }

      const payload = await res.json().catch(() => ({}))
      if (!res.ok || !payload?.success) {
        const msg = payload?.message || 'Verifikasi keamanan gagal. Muat ulang halaman.'
        setTurnstileVerified(false)
        setFormError(msg)
        toast.error(msg)
        return
      }

      setTurnstileVerified(true)
    } catch {
      const msg = 'Gagal memeriksa verifikasi keamanan. Periksa koneksi internet Anda.'
      setTurnstileVerified(false)
      setFormError(msg)
      toast.error(msg)
    } finally {
      setVerifyingTurnstile(false)
    }
  }

  useEffect(() => {
    if (!canRenderGoogle) return undefined
    let active = true
    let retryTimer = null

    const initGoogleButton = async () => {
      if (!window.google?.accounts?.id || !buttonContainerRef.current) {
        retryTimer = setTimeout(initGoogleButton, 200)
        return
      }

      const { rawNonce, hashedNonce } = await generateNoncePair()
      if (!active || !buttonContainerRef.current) return

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce: hashedNonce,
        callback: async (response) => {
          if (!response?.credential) {
            setFormError('Login Google belum berhasil. Silakan coba lagi.')
            return
          }
          setFormError('')
          setSubmitting(true)
          try {
            await signInWithGoogleIdToken({ token: response.credential, nonce: rawNonce })
            toast.success('Berhasil masuk')
          } catch (err) {
            const msg = err.message || 'Gagal masuk dengan Google. Silakan coba lagi.'
            setFormError(msg)
            toast.error(msg)
            setSubmitting(false)
          }
        },
      })

      buttonContainerRef.current.innerHTML = ''
      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'rectangular',
        locale: 'id',
        width: buttonContainerRef.current.offsetWidth || 340,
      })
    }

    initGoogleButton()

    return () => {
      active = false
      if (retryTimer) clearTimeout(retryTimer)
    }
  }, [canRenderGoogle])

  return (
    <main
      className="relative min-h-screen flex items-center justify-center bg-slate-50 bg-cover bg-center px-4 py-8"
      style={{ backgroundImage: "url('/images/login-bg.webp')" }}
    >
      <div className="absolute inset-0 bg-slate-50/75" aria-hidden="true" />
      <div className="relative z-10 w-full max-w-sm rounded-lg border border-zinc-200 bg-white p-5">
        <div className="flex items-center gap-2.5">
          <img
            src="/icons/icon-192.png"
            alt="Logo GasHub"
            className="h-8 w-8 shrink-0 object-contain"
          />
          <h1 className="text-lg font-medium text-zinc-900">Masuk ke GasHub</h1>
        </div>
        <p className="mt-1 text-base text-zinc-700">
          Tekan tombol di bawah untuk masuk menggunakan akun Google yang sudah terdaftar.
        </p>

        {!isSupabaseConfigured && (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-base text-amber-900">
            Aplikasi belum terhubung ke sistem penyimpanan. Hubungi pengelola untuk memeriksa pengaturannya.
          </p>
        )}

        {!GOOGLE_CLIENT_ID && (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-base text-amber-900">
            Layanan masuk Google belum aktif. Hubungi pengelola untuk memeriksa pengaturannya.
          </p>
        )}

        {displayError && (
          <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {displayError}
          </p>
        )}

        <div className="mt-4 flex flex-col gap-3">
          {TURNSTILE_KEY && (
            <Turnstile
              siteKey={TURNSTILE_KEY}
              onSuccess={handleTurnstileSuccess}
              onExpire={() => setTurnstileVerified(false)}
              className="w-full"
              options={{ theme: 'light', size: 'flexible' }}
            />
          )}

          {!turnstileVerified && (
            <p className="text-base text-zinc-700">
              {verifyingTurnstile
                ? 'Memvalidasi keamanan...'
                : 'Menunggu verifikasi keamanan selesai...'}
            </p>
          )}

          {submitting && (
            <p className="text-base text-zinc-700">Sedang memproses akun Google...</p>
          )}

          <div
            ref={buttonContainerRef}
            className={`w-full min-h-[44px] ${!canRenderGoogle || submitting ? 'hidden' : 'block'}`}
          />
        </div>
      </div>
    </main>
  )
}
