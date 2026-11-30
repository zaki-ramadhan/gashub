export async function onRequestPost(context) {
  const { request, env } = context

  try {
    const body = await request.json().catch(() => null)
    const token = typeof body?.token === 'string' ? body.token.trim() : ''

    if (!token) {
      return Response.json(
        { success: false, message: 'Verifikasi keamanan belum selesai.' },
        { status: 400 },
      )
    }

    if (!env.TURNSTILE_SECRET_KEY) {
      return Response.json(
        { success: false, message: 'Kunci verifikasi server belum diatur.' },
        { status: 500 },
      )
    }

    const formData = new URLSearchParams({
      secret: env.TURNSTILE_SECRET_KEY,
      response: token,
      remoteip: request.headers.get('CF-Connecting-IP') || '',
    })

    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
    })

    const outcome = await verifyRes.json()

    if (!outcome?.success) {
      return Response.json(
        { success: false, message: 'Verifikasi keamanan gagal. Silakan muat ulang halaman.' },
        { status: 403 },
      )
    }

    return Response.json({ success: true }, { status: 200 })
  } catch {
    return Response.json(
      { success: false, message: 'Gagal memeriksa verifikasi keamanan.' },
      { status: 500 },
    )
  }
}

