<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import MarkdownIt from 'markdown-it'
import Turndown from 'turndown'
const props = defineProps({source:String, locked:Boolean})
const emit = defineEmits(['change','notice'])
const md = new MarkdownIt({html:false})
const convert = new Turndown({headingStyle:'atx',codeBlockStyle:'fenced',bulletListMarker:'-'})
const mode = ref('source'), canvas = ref(), input = ref(), picker = ref(), loading=ref(false)
const header = computed(()=>props.source.match(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/)?.[0] || '')
const body = computed(()=>props.source.slice(header.value.length))
const complex = computed(()=> /<\/?[a-zA-Z]|^:::|^\s*\||^\[.+\]:|\{\{|^\$\$/m.test(body.value))
const html = computed(()=>md.render(body.value))
function sync(){
  emit('change',header.value+convert.turndown(canvas.value)+'\n')
}
async function show(v){
  if (v==='rich' && complex.value) return emit('notice','此页包含表格或组件，请用表单或源码编辑，避免格式丢失。')
  mode.value=v
  await nextTick()
  if(v==='rich') canvas.value.innerHTML=html.value
}
function format(cmd,arg){
  canvas.value.focus()
  document.execCommand(cmd,false,arg)
  sync()
}
async function image(file){
  if(!file || loading.value || props.locked) return
  if(!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size>12000000)
    return emit('notice','请使用小于 12 MB 的 PNG、JPEG 或 WebP。')
  const before=props.source, at=input.value?.selectionStart ?? before.length
  loading.value=true
  try {
    const bitmap=await createImageBitmap(file)
    const c=document.createElement('canvas')
    const scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height))
    c.width=Math.max(1,Math.round(bitmap.width*scale))
    c.height=Math.max(1,Math.round(bitmap.height*scale))
    c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height)
    bitmap.close()
    const url=c.toDataURL('image/webp',0.76)
    if(props.locked || before!==props.source || !url.startsWith('data:image/')) throw Error()
    if(new TextEncoder().encode(before).length+url.length+40>500000)
      return emit('notice','图片压缩后仍超出文章上限，请缩小后再试。')
    if(mode.value==='rich') format('insertImage',url)
    else {
      if(at<header.value.length) return emit('notice','请把光标移到正文中。')
      emit('change',before.slice(0,at)+'\n\n![插图]('+url+')\n\n'+before.slice(at))
    }
    emit('notice','图片已压缩，随正文发布。')
  } catch { emit('notice','图片未插入，请重新选择。') }
  finally { loading.value=false }
}
function paste(e){
  if(e.clipboardData.files.length){ e.preventDefault(); image(e.clipboardData.files[0]) }
  else if(mode.value==='rich'){
    e.preventDefault()
    format('insertText',e.clipboardData.getData('text/plain'))
  }
}
watch(()=>props.locked,v=>{if(v) mode.value='source'})
</script>
<template>
<div class="compose" @drop.prevent="image($event.dataTransfer.files[0])" @dragover.prevent @paste="paste">
  <nav>
    <button v-for="(label,k) in {source:'Markdown',rich:'可视化',preview:'预览'}" :aria-pressed="mode===k" :disabled="locked || loading" @click="show(k)">{{ label }}</button>
    <template v-if="mode==='rich'">
      <button @mousedown.prevent @click="format('bold')"><b>粗体</b></button>
      <button @mousedown.prevent @click="format('italic')"><i>斜体</i></button>
      <button @mousedown.prevent @click="format('formatBlock','h1')">H1</button>
      <button @mousedown.prevent @click="format('formatBlock','h2')">H2</button>
      <button @mousedown.prevent @click="format('insertUnorderedList')">列表</button>
      <button @mousedown.prevent @click="format('undo')">撤销</button>
    </template>
    <button v-if="mode!=='preview'" :disabled="locked || loading" @click="picker.click()">＋ 图片</button>
    <input hidden type="file" ref="picker" accept="image/png,image/jpeg,image/webp" @change="image($event.target.files[0]);$event.target.value=''"/>
  </nav>
  <textarea v-if="mode==='source'" ref="input" :value="source" :disabled="locked" aria-label="Markdown 正文" @input="emit('change',$event.target.value)" spellcheck="false"/>
  <div v-else-if="mode==='rich'" class="vp-doc" role="textbox" aria-label="可视化正文" ref="canvas" contenteditable="true" @input="sync" @click="e=>{if(e.target.closest('a'))e.preventDefault()}"/>
  <div v-else class="vp-doc" v-html="html"/>
</div>
</template>
<style scoped>
.compose{display:flex;flex-direction:column;min-height:0;flex:1;gap:8px}
nav{display:flex;gap:4px;flex-wrap:wrap}
button{padding:4px 9px;border-radius:6px}
button:hover,button[aria-pressed=true]{background:var(--vp-c-brand-soft);color:var(--vp-c-brand-1)}
textarea,.vp-doc{overflow:auto;flex:1;min-height:0;background:var(--vp-c-bg-soft);padding:16px;border-radius:10px;overflow-wrap:anywhere}
textarea{font:14px/1.75 var(--vp-font-family-mono);resize:none}
</style>
