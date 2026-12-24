import assert from 'node:assert/strict'
import worker from './worker.mjs'
const env = {CLIENT_ID:'test',CLIENT_SECRET:'test',SESSION_KEY:btoa('x'.repeat(32))}
const site = 'https://jymfignt.github.io'
const call = (path, options) => worker.fetch(new Request('https://example.org'+path,options),env)
const login = await call('/login')
const cookie = login.headers.get('set-cookie').split(';')[0]
const state = new URL(login.headers.get('location')).searchParams.get('state')
const callback = () => call('/callback?code=test&state='+state,{headers:{cookie}})
assert.equal((await call('/callback?code=test&state=bad',{headers:{cookie}})).status,403)
let id = 1
let writes = 0
globalThis.fetch = async (url, opts) => {
  if(url.endsWith('/access_token')) return Response.json({access_token:'secret-token'})
  if(url.endsWith('/user')) return Response.json({id})
  assert(url.endsWith('/contents/docs/posts/test.md'))
  assert.equal(opts.method,'PUT')
  const body = JSON.parse(opts.body)
  assert.equal(Buffer.from(body.content,'base64').toString(),'你好')
  writes++
  return body.sha ? new Response(null,{status:409}) : Response.json({content:{sha:'a'.repeat(40)}})
}
assert.equal((await callback()).status,403)
id = 147328457
const html = await (await callback()).text()
assert(!html.includes('secret-token'))
const session = html.match(/jingSession:"([^"]+)"/)[1]
const save = (path,sha,origin=site,token=session) => call('/publish',{
  method:'POST', headers:{Origin:origin,Authorization:'Bearer '+token},
  body:JSON.stringify({path,sha,text:'你好'})
})
const post = 'posts/test.md'
assert.equal((await save(post,null,site,'fake')).status,401)
assert.equal((await save(post,null,'https://other.example')).status,403)
for(const path of ['../a.md','posts/../x.md','.github/workflows/build.yml','index.md','posts/a.vue'])
  assert.equal((await save(path)).status,400)
assert.equal((await save(post)).status,200)
assert.equal((await save(post,'b'.repeat(40))).status,409)
assert.equal(writes,2)
console.log('Owner, state, origin, session, paths, UTF-8 and conflict tests passed')
