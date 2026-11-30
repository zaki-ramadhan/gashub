import { useState } from 'react'
import { Button } from '@components/ui/Button'
import { isSupabaseConfigured } from '@lib/supabase'
import { Turnstile } from '@marsidev/react-turnstile'
import { signInWithGoogle } from '@services/authService'

const TURNSTILE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''

export function LoginView({ authError = '' }) {
  const [captchaToken, setCaptchaToken] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const displayError = formError || authError

  const handleGoogleLogin = async () => {
    setFormError('')
    if (TURNSTILE_KEY && !captchaToken) {
      setFormError('Tunggu sebentar sampai verifikasi keamanan selesai, lalu coba lagi.')
      return
    }

    setSubmitting(true)
    try {
      await signInWithGoogle()
    } catch (err) {
      setFormError(err.message || 'Gagal masuk dengan Google. Silakan coba lagi.')
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-sm rounded-lg border border-zinc-200 bg-white p-5">
        <h1 className="text-lg font-medium text-zinc-900">Masuk ke GasHub</h1>
        <p className="mt-1 text-base text-zinc-700">
          Tekan tombol di bawah untuk masuk menggunakan akun Google yang sudah terdaftar.
        </p>

        {!isSupabaseConfigured && (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-base text-amber-900">
            Pengaturan koneksi database (.env) belum diisi. Lengkapi file .env terlebih dahulu.
          </p>
        )}

        {displayError && (
          <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {displayError}
          </p>
        )}

        <div className="mt-4 flex flex-col gap-3">
          {TURNSTILE_KEY && (
            <Turnstile siteKey={TURNSTILE_KEY} onSuccess={setCaptchaToken} />
          )}

          <Button
            onClick={handleGoogleLogin}
            loading={submitting}
            disabled={!isSupabaseConfigured || (Boolean(TURNSTILE_KEY) && !captchaToken)}
            className="w-full"
          >
            Masuk dengan Google
          </Button>
        </div>
      </div>
    </main>
  )
}
