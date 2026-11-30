import { onRequestPost } from './api/verify-turnstile.js'

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    if (url.pathname === '/api/verify-turnstile' && request.method === 'POST') {
      return onRequestPost({ request, env, ctx })
    }

    return env.ASSETS.fetch(request)
  },
}

