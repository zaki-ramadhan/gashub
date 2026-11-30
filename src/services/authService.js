import { isSupabaseConfigured, supabase } from '@lib/supabase'
import { toFriendlyErrorMessage } from '@utils/errorMessages'

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Aplikasi belum terhubung ke sistem penyimpanan.')
  }
  return supabase
}

export async function getActiveSession() {
  if (!isSupabaseConfigured || !supabase) return null
  const { data, error } = await supabase.auth.getSession()
  if (error) throw new Error('Gagal memeriksa sesi masuk.')
  return data.session
}

export async function checkAllowedAccount(email) {
  const client = ensureSupabase()
  const cleanEmail = String(email ?? '').trim().toLowerCase()
  if (!cleanEmail) return { allowed: false, error: null }

  const { data, error } = await client
    .from('allowed_emails')
    .select('email')
    .eq('email', cleanEmail)
    .maybeSingle()

  if (error) {
    return { allowed: false, error: error.message }
  }
  return { allowed: Boolean(data?.email), error: null }
}

export async function signInWithGoogleIdToken({ token, nonce }) {
  const client = ensureSupabase()
  const { data, error } = await client.auth.signInWithIdToken({
    provider: 'google',
    token,
    nonce,
  })

  if (error) {
    throw new Error(toFriendlyErrorMessage(error, 'Gagal masuk dengan akun Google. Silakan coba lagi.'))
  }
  return data
}

export async function signOutUser() {
  const client = ensureSupabase()
  const { error } = await client.auth.signOut()
  if (error) throw new Error('Gagal keluar dari akun.')
}
