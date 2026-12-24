<script setup>
import { ref, computed } from 'vue'
import { load,dump,JSON_SCHEMA } from 'js-yaml'
const props=defineProps({source:String,locked:Boolean})
const emit=defineEmits(['change'])
const match=props.source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
const data=ref(null)
try { if(match)data.value=load(match[1],{schema:JSON_SCHEMA}) } catch {}
const body=ref(match ? props.source.slice(match[0].length) : props.source)
const rows=computed(()=>data.value?.features || data.value?.records)
const labels={icon:'图标',title:'标题',details:'简介',link:'链接',tags:'技术栈 / 标签',cover:'封面网址',author:'作者 / 艺术家',category:'分类',rating:'星级 1–5',state:'状态',date:'日期',comment:'短评',name:'名字',text:'主标题',tagline:'副标题',resume:'公开简历链接'}
const fields=computed(()=>data.value?.features?['icon','title','details']:data.value?.fields || [])
const selected=ref(0)
function apply(){
  if(!props.locked)emit('change','---\n'+dump(data.value,{lineWidth:-1,noRefs:true,schema:JSON_SCHEMA})+'---\n'+body.value)
}
function move(i){
  if(i<0||i>=rows.value.length)return
  rows.value.splice(i,0,rows.value.splice(selected.value,1)[0])
  selected.value=i
  apply()
}
function add(){
  selected.value=rows.value.push({title:'新条目'})-1
  apply()
}
function remove(){
  if(!confirm('从当前草稿移除这一项？发布后才会对外生效。'))return
  rows.value.splice(selected.value,1)
  selected.value=Math.max(0,selected.value-1)
  apply()
}
</script>
<template>
<div class="form">
  <p v-if="!data">无法解析页面，请切换到源码检查 YAML。</p>
  <fieldset v-else :disabled="locked">
    <template v-if="data.hero">
      <label v-for="k in ['name','text','tagline']">{{labels[k]}}<input v-model="data.hero[k]" @input="apply"/></label>
    </template>
    <template v-if="rows">
      <nav><select v-if="rows.length" v-model="selected" aria-label="选择条目">
        <option v-for="(item,i) in rows" :value="i">{{i+1}} · {{item.title}}</option>
      </select>
      <button @click="add">＋ 新增</button><button @click="move(selected-1)">上移</button>
      <button @click="move(selected+1)">下移</button><button v-if="rows.length" @click="remove">移除</button></nav>
      <article v-if="rows[selected]" :key="selected">
        <label v-for="k in fields">{{labels[k]||k}}
          <select v-if="k==='rating'" v-model="rows[selected][k]" @change="apply"><option value="">未评分</option><option v-for="n in 5" :value="n">{{'★'.repeat(n)}}</option></select>
          <input v-else v-model="rows[selected][k]" @input="apply"/>
        </label>
        <div class="sample"><b>{{rows[selected].icon}} {{rows[selected].title}}</b><p>{{rows[selected].details||rows[selected].comment}}</p><small>{{rows[selected].tags||rows[selected].author}}</small></div>
      </article>
    </template>
    <label v-if="'resume' in data">公开简历链接<input v-model="data.resume" @input="apply"/></label>
    <label v-if="body.trim()">正文 · Markdown<textarea v-model="body" rows="8" @input="apply"/></label>
  </fieldset>
</div>
</template>
<style scoped>
.form{overflow:auto;min-height:0;flex:1}
fieldset{border:0;min-width:0;padding:0}
label,nav{display:flex;align-items:center;gap:10px;margin-bottom:10px;color:var(--vp-c-text-2)}
input,select,textarea,.sample{background:var(--vp-c-bg-soft);color:var(--vp-c-text-1);flex:1;min-width:0;padding:9px;border-radius:8px}
nav{flex-wrap:wrap;padding:8px 0;border-block:1px solid var(--vp-c-divider)}
button,b{color:var(--vp-c-brand-1)}
.sample{padding:16px;margin-bottom:16px}
</style>
