// GitHub App OAuth gateway. No GitHub credential is exposed to the site.
const site = 'https://jymfignt.github.io'
const repo = 'jymfignt/jymfignt.github.io'
const owner = 147328457
const encode = s => new TextEncoder().encode(s)
const base64 = bytes => btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''))
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const cookie = '__Host-jing_state'
const flags = '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='

async function key(env) {
  return crypto.subtle.importKey('raw', bytes(env.SESSION_KEY), 'AES-GCM', false, ['encrypt','decrypt'])
}

async function seal(env, token) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const body = JSON.stringify({ token, until: Date.now() + 3600000 })
  const data = await crypto.subtle.encrypt({name:'AES-GCM', iv}, await key(env), encode(body))
  return base64(iv) + '.' + base64(new Uint8Array(data))
}

async function open(env, auth) {
  try {
    if (!auth?.startsWith('Bearer ')) return
    const [iv, data] = auth.slice(7).split('.')
    const raw = await crypto.subtle.decrypt({name:'AES-GCM', iv:bytes(iv)}, await key(env), bytes(data))
    const session = JSON.parse(new TextDecoder().decode(raw))
    if (session.until > Date.now()) return session.token
  } catch { return }
}

function github(token, path, body) {
  return fetch('https://api.github.com' + path, {
    method: body ? 'PUT' : 'GET', redirect: 'error',
    headers: { Authorization:'Bearer ' + token, 'User-Agent':'jing-editor', 'Content-Type':'application/json' },
    body: body && JSON.stringify(body)
  })
}

async function handle(req, env) {
  const url = new URL(req.url)
  const redirect_uri = url.origin + '/callback'
  if (url.pathname === '/login' && req.method === 'GET') {
    const state = crypto.randomUUID()
    const params = new URLSearchParams({client_id:env.CLIENT_ID, redirect_uri, state})
    return new Response(null, {status:302, headers:{
      Location:'https://github.com/login/oauth/authorize?' + params,
      'Set-Cookie': cookie + '=' + state + flags + '600'
    }})
  }
  if (url.pathname === '/callback' && req.method === 'GET') {
    const state = url.searchParams.get('state')
    const code = url.searchParams.get('code')
    if (!code || !state || !req.headers.get('Cookie')?.split(/; */).includes(cookie + '=' + state))
      return new Response('Invalid login state', {status:403})
    const result = await fetch('https://github.com/login/oauth/access_token', {
      method:'POST', headers:{Accept:'application/json'},
      body:new URLSearchParams({client_id:env.CLIENT_ID, client_secret:env.CLIENT_SECRET, code, redirect_uri})
    })
    const token = (await result.json()).access_token
    if (!token || (await (await github(token, '/user')).json()).id !== owner)
      return new Response('Only the site owner may publish.', {status:403})
    const session = await seal(env, token)
    const nonce = crypto.randomUUID()
    return new Response(`<meta charset=utf-8>登录成功，可以关闭此窗口。<script nonce="${nonce}">window.opener?.postMessage({jingSession:"${session}"},"${site}");window.close()</script>`, {
      headers:{'Content-Type':'text/html; charset=utf-8','Set-Cookie':cookie+'='+flags+'0',
        'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; script-src 'nonce-"+nonce+"'"}
    })
  }
  if (req.headers.get('Origin') !== site || url.pathname !== '/publish')
    return new Response(null,{status:403})
  if (req.method === 'OPTIONS') return new Response(null,{status:204})
  if (req.method !== 'POST') return new Response(null,{status:405})
  const token = await open(env, req.headers.get('Authorization'))
  if (!token) return new Response(null,{status:401})
  const {path, text, sha} = await req.json()
  const valid = /^(?:index|(?:posts|projects|arts)\/(?:[\p{L}\p{N}_-]+\/)*[\p{L}\p{N}_-]+)\.md$/u
  if (typeof path !== 'string' || !valid.test(path) || typeof text !== 'string' ||
      !text.trim() || encode(text).length > 500000 ||
      (sha ? !/^[0-9a-f]{40}$/.test(sha) : !/^posts\/[a-z0-9][a-z0-9-]*\.md$/.test(path)))
    return new Response(null,{status:400})
  const file = '/repos/' + repo + '/contents/docs/' + path.split('/').map(encodeURIComponent).join('/')
  const saved = await github(token, file, {message:'Edit docs/' + path, branch:'main',
    content:base64(encode(text)), sha:sha || undefined})
  if (!saved.ok) return new Response(null,{status:saved.status})
  return Response.json({sha:(await saved.json()).content.sha})
}

export default {
  async fetch(req, env) {
    let res
    try { res = await handle(req, env) } catch { res = new Response(null,{status:502}) }
    res.headers.set('Cache-Control','no-store')
    res.headers.set('Referrer-Policy','no-referrer')
    res.headers.set('Access-Control-Allow-Origin',site)
    res.headers.set('Access-Control-Allow-Headers','Authorization, Content-Type')
    res.headers.set('Access-Control-Allow-Methods','POST')
    return res
  }
}
