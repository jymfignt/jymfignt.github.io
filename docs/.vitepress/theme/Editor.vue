<script setup>
import {bindPage} from "./inline"
import { watch,ref, computed, onMounted, onUnmounted } from 'vue'
import { useData } from 'vitepress'
import PageForm from './PageForm.vue'
import Composer from './Composer.vue'
import { useDrafts } from './drafts'

const repo = 'jymfignt/jymfignt.github.io'
const github = 'https://github.com/' + repo
const gateway = import.meta.env.VITE_EDITOR_ORIGIN
const { page } = useData()
const enabled = ref(false), dialog = ref()
const text = ref(''), original = ref(''), path = ref(''), slug = ref(''), sha = ref('')
const status = ref(''), busy = ref(false), session = ref('')
const creating = computed(() => !path.value)
const file = computed(() => path.value || 'posts/' + slug.value + '.md')
const {id,list,begin,drafts,note,size,drop,track,progress}=useDrafts(text,original,slug,path,sha,busy,status)
const valid = computed(() => size.value<=500000 && !busy.value && text.value.trim() &&
  (creating.value ? /^[a-z0-9][a-z0-9-]{0,79}$/.test(slug.value) : sha.value && text.value !== original.value))
const link = computed(() => creating.value
  ? github + '/new/main/docs/posts?filename=' + encodeURIComponent(slug.value+'.md')
  : github + '/edit/main/docs/' + path.value.split('/').map(encodeURIComponent).join('/'))
const panel=ref(false), form=ref(false), revision=ref(0), query=ref('')
const hasForm=computed(()=>text.value.startsWith('---') && /^(features|hero|records|resume):/m.test(text.value))
const {theme}=useData()
const pages=computed(()=>{
  const sections=['posts','projects'].flatMap(k=>(k==='projects' ? theme.value.projectPages : theme.value.sidebar['/posts/'].items).filter(p=>p.link && !p.link.startsWith('/')).map(p=>[p.text,k+'/'+p.link+'.md']))
  return [['中文首页','index.md'],['项目卡片','projects/index.md'],['文艺角','arts/index.md'],['书籍','arts/books.md'],['影视','arts/reviews.md'],['音乐','arts/music.md'],['诗歌','arts/poems.md'],...sections].filter(a=>a.join(' ').toLowerCase().includes(query.value.toLowerCase()))
})
function manage(){
  note.value=''
  list()
  panel.value=true
  query.value=''
  dialog.value.showModal()
}
function discard(k){
  if(confirm('删除本机上的这份草稿？'))drop(k)
}
function downloadSaved(d){
  download(d.text,d.path||d.slug+'.md')
}

const editing=ref(false)
let unbind
function finish(review){
  unbind?.()
  unbind=null
  editing.value=false
  if(review){revision.value++;dialog.value.showModal()}
  else id.value=''
}
async function inline(){
  await start(false)
  if(!sha.value)return
  if(text.value!==original.value){status.value='有草稿需要先核对，请在编辑器中继续。';return}
  try {unbind=bindPage(text.value,v=>text.value=v)} catch {unbind=null}
  if(!unbind){status.value='本页没有可直接修改的纯文本，或线上版本已变动，请在编辑器中继续。';return}
  editing.value=true
  dialog.value.close()
}
watch(()=>page.value.relativePath,()=>{if(editing.value)finish(false)},{flush:'sync'})
onUnmounted(()=>{clearTimeout(sessionTimer);unbind?.()})
let popup,sessionTimer
function receive(e) {
  if (gateway && popup && e.source === popup && e.origin === gateway && e.data?.jingSession) {
    session.value = e.data.jingSession
    clearTimeout(sessionTimer)
    sessionTimer=setTimeout(()=>{session.value=''; status.value='登录已过期，草稿仍保存在本机。'},3600000)
    popup = null
    status.value = '已通过站主验证'
  }
}
function login() {
  popup = window.open(gateway+'/login','_blank','popup,width=520,height=700')
  status.value = popup ? '请在新窗口完成登录' : '请允许登录弹窗'
}
onMounted(() => {
  const mode = new URLSearchParams(location.search).get('edit')
  try {
    if (mode === '1') localStorage.setItem('jing:tools','1')
    enabled.value = localStorage.getItem('jing:tools') === '1'
  } catch { enabled.value = mode === '1' }
  window.addEventListener('message', receive)
})
onUnmounted(() => window.removeEventListener('message',receive))
function hide() {
  popup=null
  clearTimeout(sessionTimer)
  session.value = ''
  enabled.value = false
  try { localStorage.removeItem('jing:tools') } catch {}
  const url = new URL(location.href)
  url.searchParams.delete('edit')
  history.replaceState(history.state,'',url)
}
function close() {
  if(busy.value || (note.value.includes('未保存') && !confirm('未保存，仍要关闭？')))return
  id.value=''
  dialog.value.close()
}
async function start(isNew,target=page.value.relativePath,d) {
  id.value=''
  panel.value=false
  form.value=false
  revision.value++
  note.value=''
  path.value = isNew ? '' : target
  sha.value = slug.value = status.value = ''
  original.value = text.value = isNew ? '# 标题\n\n' : ''
  if(!dialog.value.open) dialog.value.showModal()
  if(isNew){
    list()
    const recent=drafts.value.find(v=>!v.path)
    return begin(d || (recent && confirm('恢复最近一篇未发布文章？') ? recent : undefined))
  }
  busy.value = true
  try {
    const res = await fetch('https://api.github.com/repos/'+repo+'/contents/docs/'+path.value.split('/').map(encodeURIComponent).join('/')+'?ref=main',{cache:'no-store'})
    if (!res.ok) throw Error()
    const data = await res.json()
    if (data.encoding !== 'base64' || !data.sha) throw Error()
    original.value = text.value = new TextDecoder().decode(Uint8Array.from(atob(data.content),c=>c.charCodeAt(0)))
    sha.value = data.sha
    begin(d)
    form.value=hasForm.value
  } catch { status.value = '无法读取源码，请直接在 GitHub 编辑。' }
  finally { busy.value = false }
}
async function copy() {
  try {
    await navigator.clipboard.writeText(text.value)
    status.value = '已复制。打开 GitHub，粘贴全文并确认提交。'
  } catch { status.value = '请手动全选并复制正文。' }
}
async function restore(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file || busy.value) return
  if (file.size > 500000) { status.value = '草稿过大'; return }
  if (text.value !== original.value && !confirm('用草稿替换当前编辑内容？')) return
  busy.value=true
  const imported=await file.text().finally(()=>busy.value=false)
  text.value = imported
  form.value=false
  revision.value++
}
function draft(){download(text.value,file.value)}
function download(source,name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([source],{type:'text/markdown'}))
  a.download = name.split('/').pop().replace(/^\.md$/,'draft.md')
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function publish() {
  if(!valid.value)return
  if(creating.value && !/^# +\S/m.test(text.value)){
    status.value='请先用一级标题填写文章名，例如 # 我的第一篇笔记'
    return
  }
  if (!confirm('公开发布 docs/'+file.value+' 到 main 并触发部署？')) return
  busy.value = true
  try {
    const res = await fetch(gateway+'/publish',{method:'POST', headers:{
      Authorization:'Bearer '+session.value, 'Content-Type':'application/json'
    },body:JSON.stringify({path:file.value,text:text.value,sha:sha.value})})
    if (res.status === 401) { session.value = ''; status.value = '登录已过期，请重新登录。'; return }
    if ([409,422].includes(res.status)) { status.value = '文件已变化或同名。请下载草稿，重新加载后核对。'; return }
    if (res.status===403){status.value='没有仓库写入权限，请检查 GitHub App 的授权。';return}
    if (res.status===400){status.value='文件路径或内容不符合发布要求，请检查正文和地址。';return}
    if (!res.ok) throw Error()
    sha.value = (await res.json()).sha
    drop(id.value)
    note.value=''
    track(file.value,sha.value)
    path.value = file.value
    original.value = text.value
    slug.value=''
    status.value = '提交成功，网站构建完成后更新。'
  } catch { status.value = '未能确认提交，请保留草稿并检查 GitHub。' }
  finally { busy.value = false }
}
</script>

<template>
  <div v-if="enabled" class="jing-tools">
    <div class="bar" v-if="editing">
      <small>点击虚线处编辑 · {{note||'回车结束一行'}}</small>
      <button class="primary" @click="finish(true)">核对与发布</button>
      <button @click="finish(false)">返回阅读</button>
    </div>
    <div v-else class="bar">
      <a v-if="progress" :href="github+'/actions'" target="_blank" rel="noopener">{{progress}}</a>
      <button v-if="session && page.relativePath?.endsWith('.md')" @click="inline">就地编辑</button>
      <button v-if="page.relativePath?.endsWith('.md')" @click="start(false)">编辑本页</button>
      <button class="primary" @click="start(true)">＋ 写文章</button>
      <button v-if="gateway && !session" @click="login">站主登录</button>
      <button v-if="session" @click="manage">管理中心</button>
      <button @click="hide">退出</button>
    </div>
    <dialog ref="dialog" aria-label="内容编辑" @cancel.prevent="close">
      <header><strong>{{ panel ? '管理中心' : creating ? '新技术文章' : '编辑本页' }}</strong>
        <button v-if="!panel && hasForm" :disabled="busy" @click="form=!form">{{form?'源码':'表单'}}</button>
        <button :disabled="busy" @click="close">关闭</button>
      </header>
      <div v-if="panel" class="paper">
        <small>草稿保存在这台设备的浏览器内，公共电脑使用后请删除。</small>
        <h3>本机草稿 · {{drafts.length}}</h3>
        <p v-for="d in drafts" :key="d.key">
          <button @click="start(!d.path,d.path,d)">{{d.path||d.slug||'未命名文章'}} · {{new Date(d.time).toLocaleString()}}</button>
          <button @click="downloadSaved(d)">下载</button><button @click="discard(d.key)">删除</button>
        </p>
        <h3>页面与作品 · {{pages.length}}</h3>
        <input v-model="query" type="search" placeholder="搜索标题或路径"/>
        <p v-for="[title,url] in pages" :key="url"><button @click="start(false,url)">{{title}}</button>
          <a :href="github+'/commits/main/docs/'+url" target="_blank" rel="noopener">历史 ↗</a></p>
        <a :href="github+'/actions'" target="_blank" rel="noopener">部署记录 ↗</a>
      </div>
      <template v-else>
      <label v-if="creating">文章地址 /posts/<input v-model.trim="slug" :disabled="busy" placeholder="小写英文、数字、短横线" maxlength="80" />.md</label>
      <small v-else>docs/{{ file }} · {{form?'修改后会自动保存本地草稿':'请保留原有 YAML 和 HTML 结构'}}</small>
      <PageForm :key="revision" v-if="form && hasForm" :source="text" :locked="busy" @change="v=>text=v"/>
      <Composer v-else :key="revision" :source="text" :locked="busy || (!creating && !sha)" @change="v=>text=v" @notice="v=>status=v"/>
      <small :style="{color:size>500000?'#c54b31':''}">{{ Math.ceil(size/1000) }} / 500 KB · {{size>500000?'超限，请减少图片或拆分文章':note||'草稿仅存本机'}} <a v-if="progress" :href="github+'/actions'" target="_blank" rel="noopener">{{progress}}</a></small>
      <small role="status">{{ busy ? '处理中…' : status || (session ? '仅发布可公开的内容' : '复制正文后在 GitHub 粘贴并提交。编辑已有页面时请先核对最新版本。') }}</small>
      <footer>
        <button @click="$refs.pick.click()" :disabled="busy">导入草稿</button>
        <input ref="pick" type="file" hidden accept=".md,.txt" @change="restore" />
        <button @click="draft" :disabled="!text">下载草稿</button>
        <button @click="copy" :disabled="!text">复制全文</button>
        <a v-if="!creating || valid" :href="link" target="_blank" rel="noopener noreferrer">打开 GitHub ↗</a>
        <button v-if="gateway && !session" class="primary" @click="login">站主登录</button>
        <button v-if="session" class="primary" :disabled="!valid" @click="publish">公开发布</button>
      </footer>
      </template>
    </dialog>
  </div>
</template>

<style scoped>
.jing-tools {font-size:14px;color:var(--vp-c-text-1)}
.bar,header,footer {display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.bar,dialog {background:var(--vp-c-bg);border:1px solid var(--vp-c-divider);border-radius:16px;box-shadow:var(--vp-shadow-3);color:inherit}
.bar {position:fixed;max-width:calc(100vw - 24px);bottom:12px;right:12px;z-index:35;padding:6px}
button,a {padding:6px 12px;border-radius:10px;font-weight:500}
button:hover,a:hover {background:var(--vp-c-bg-soft)}
button.primary {background:var(--vp-c-brand-1);color:var(--vp-c-bg)}
button:disabled {opacity:.45;cursor:default}
dialog {margin:auto;width:min(850px,96vw);height:min(880px,96dvh);padding:18px}
dialog[open] {display:flex;flex-direction:column;gap:12px}
dialog::backdrop {background:#10182788}
strong {margin-right:auto;font-size:18px}
input,textarea,.paper {background:var(--vp-c-bg-soft);border-radius:8px;padding:10px}
textarea,.paper {min-height:0;flex:1;overflow:auto;overflow-wrap:anywhere}
textarea {font:14px/1.75 var(--vp-font-family-mono);resize:none}
input:focus,textarea:focus {outline:2px solid var(--vp-c-brand-1)}
small {color:var(--vp-c-text-2);font-size:13px}
footer {justify-content:flex-end}
a {color:var(--vp-c-brand-1)}
.paper h3{font-size:17px;margin:12px 0;font-weight:600}
.paper p{border-bottom:1px solid var(--vp-c-divider);padding:6px 0}
.paper input{background:var(--vp-c-bg);width:100%}
@media(max-width:600px){dialog{padding:10px;gap:5px}button,a{padding:4px 7px}input{max-width:55vw}footer{gap:2px}}
</style>
<style>
[data-jing-edit]{cursor:text;outline:1px dashed var(--vp-c-brand-1);outline-offset:3px;border-radius:4px}
[data-jing-edit]:focus{outline:2px solid #c48923;background-color:var(--vp-c-brand-soft)}
body:has([data-jing-edit]) .shelf .filters{pointer-events:none;opacity:.5}
</style>
