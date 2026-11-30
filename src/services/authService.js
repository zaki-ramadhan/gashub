import { isSupabaseConfigured, supabase } from '@lib/supabase'

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Koneksi database belum diatur di file env.')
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
  if (!cleanEmail) return false

  const { data, error } = await client
    .from('email_diizinkan')
    .select('email')
    .eq('email', cleanEmail)
    .maybeSingle()

  if (error) return false
  return Boolean(data?.email)
}

export async function signInWithGoogle() {
  const client = ensureSupabase()
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      queryParams: {
        prompt: 'select_account',
      },
    },
  })

  if (error) {
    throw new Error(error.message || 'Gagal menghubungkan ke akun Google.')
  }
}

export async function signOutUser() {
  const client = ensureSupabase()
  const { error } = await client.auth.signOut()
  if (error) throw new Error('Gagal keluar dari akun.')
}
