<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useData } from 'vitepress'
import MarkdownIt from 'markdown-it'

const repo = 'jymfignt/jymfignt.github.io'
const github = 'https://github.com/' + repo
const gateway = import.meta.env.VITE_EDITOR_ORIGIN
const { page } = useData()
const enabled = ref(false), dialog = ref()
const text = ref(''), original = ref(''), path = ref(''), slug = ref(''), sha = ref('')
const status = ref(''), busy = ref(false), preview = ref(false), session = ref('')
const creating = computed(() => !path.value)
const file = computed(() => path.value || 'posts/' + slug.value + '.md')
const valid = computed(() => !busy.value && text.value.trim() &&
  (creating.value ? /^[a-z0-9][a-z0-9-]{0,79}$/.test(slug.value) : sha.value && text.value !== original.value))
const link = computed(() => creating.value
  ? github + '/new/main/docs/posts?filename=' + encodeURIComponent(slug.value+'.md')
  : github + '/edit/main/docs/' + path.value.split('/').map(encodeURIComponent).join('/'))
const md = new MarkdownIt({html:false}).disable('image')
const rendered = computed(() => md.render(text.value))
let popup
function receive(e) {
  if (gateway && popup && e.source === popup && e.origin === gateway && e.data?.jingSession) {
    session.value = e.data.jingSession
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
  session.value = ''
  enabled.value = false
  try { localStorage.removeItem('jing:tools') } catch {}
  const url = new URL(location.href)
  url.searchParams.delete('edit')
  history.replaceState(history.state,'',url)
}
function close() {
  if (!busy.value && (text.value === original.value || confirm('关闭会丢弃尚未保存的修改，继续吗？')))
    dialog.value.close()
}
async function start(isNew) {
  path.value = isNew ? '' : page.value.relativePath
  sha.value = slug.value = status.value = ''
  preview.value = false
  original.value = text.value = isNew ? '# 标题\n\n' : ''
  dialog.value.showModal()
  if (isNew) return
  busy.value = true
  try {
    const res = await fetch('https://api.github.com/repos/'+repo+'/contents/docs/'+path.value.split('/').map(encodeURIComponent).join('/')+'?ref=main',{cache:'no-store'})
    if (!res.ok) throw Error()
    const data = await res.json()
    if (data.encoding !== 'base64' || !data.sha) throw Error()
    original.value = text.value = new TextDecoder().decode(Uint8Array.from(atob(data.content),c=>c.charCodeAt(0)))
    sha.value = data.sha
  } catch { status.value = '无法读取源码，请直接在 GitHub 编辑。' }
  finally { busy.value = false }
}
async function copy() {
  try {
    await navigator.clipboard.writeText(text.value)
    status.value = '已复制。打开 GitHub，粘贴全文并确认提交。'
  } catch { preview.value = false; status.value = '请手动全选并复制正文。' }
}
async function restore(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file || busy.value) return
  if (file.size > 500000) { status.value = '草稿过大'; return }
  if (text.value !== original.value && !confirm('用草稿替换当前编辑内容？')) return
  text.value = await file.text()
  preview.value = false
}
function draft() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text.value],{type:'text/markdown'}))
  a.download = file.value.split('/').pop().replace(/^\.md$/,'draft.md')
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function publish() {
  if (!valid.value || !confirm('公开发布 docs/'+file.value+' 到 main 并触发部署？')) return
  busy.value = true
  try {
    const res = await fetch(gateway+'/publish',{method:'POST', headers:{
      Authorization:'Bearer '+session.value, 'Content-Type':'application/json'
    },body:JSON.stringify({path:file.value,text:text.value,sha:sha.value})})
    if (res.status === 401) { session.value = ''; status.value = '登录已过期，请重新登录。'; return }
    if ([409,422].includes(res.status)) { status.value = '文件已变化或同名。请下载草稿，重新加载后核对。'; return }
    if (!res.ok) throw Error()
    sha.value = (await res.json()).sha
    path.value = file.value
    original.value = text.value
    status.value = '提交成功，网站构建完成后更新。'
  } catch { status.value = '未能确认提交，请保留草稿并检查 GitHub。' }
  finally { busy.value = false }
}
</script>

<template>
  <div v-if="enabled" class="jing-tools">
    <div class="bar">
      <button v-if="page.relativePath?.endsWith('.md')" @click="start(false)">编辑本页</button>
      <button class="primary" @click="start(true)">＋ 写文章</button>
      <button @click="hide">退出</button>
    </div>
    <dialog ref="dialog" aria-label="内容编辑" @cancel.prevent="close">
      <header><strong>{{ creating ? '新技术文章' : '编辑本页' }}</strong>
        <button @click="preview=!preview">{{ preview ? '返回编辑' : '预览' }}</button>
        <button :disabled="busy" @click="close">关闭</button>
      </header>
      <label v-if="creating">文章地址 /posts/<input v-model.trim="slug" :disabled="busy" placeholder="小写英文、数字、短横线" maxlength="80" />.md</label>
      <small v-else>docs/{{ file }} · 请保留原有 YAML 和 HTML 结构</small>
      <div v-if="preview" class="paper">
        <small>基础 Markdown 预览 · 图片、HTML 和主题组件以构建为准</small>
        <div class="vp-doc" v-html="rendered"/>
      </div>
      <textarea v-else v-model="text" aria-label="Markdown 正文" :disabled="busy || (!creating && !sha)" spellcheck="false" />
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
    </dialog>
  </div>
</template>

<style scoped>
.jing-tools {font-size:14px;color:var(--vp-c-text-1)}
.bar,header,footer {display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.bar,dialog {background:var(--vp-c-bg);border:1px solid var(--vp-c-divider);border-radius:16px;box-shadow:var(--vp-shadow-3);color:inherit}
.bar {position:fixed;bottom:18px;right:18px;z-index:35;padding:6px}
button,a {padding:6px 12px;border-radius:10px;font-weight:500}
button:hover,a:hover {background:var(--vp-c-bg-soft)}
button.primary {background:var(--vp-c-brand-1);color:var(--vp-c-bg)}
button:disabled {opacity:.45;cursor:default}
dialog {margin:auto;width:min(850px,96vw);height: min(800px,92dvh);padding:18px}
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
</style>
