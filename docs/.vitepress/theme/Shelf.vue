<script setup>
import {useData} from 'vitepress'
import {ref,computed} from 'vue'
const {frontmatter:f}=useData()
const q=ref(''),score=ref(''),category=ref(''),year=ref('')
const rows=computed(()=>f.value.records||[])
const kinds=computed(()=>[...new Set(rows.value.map(r=>r.category||r.tags||r.state).filter(Boolean))])
const years=computed(()=>[...new Set(rows.value.map(r=>String(r.date||'').slice(0,4)).filter(Boolean))].sort().reverse())
const results=computed(()=>rows.value.map((r,i)=>({...r,i})).filter(r=>
 (!score.value||String(r.rating||'0')===score.value) &&
 (!year.value||String(r.date||'').startsWith(year.value)) &&
 (!category.value||[r.category,r.tags,r.state].includes(category.value)) &&
 Object.values(r).join(' ').toLowerCase().includes(q.value.toLowerCase())))
function safe(link){return /^(https:\/\/|\/(?!\/))/.test(link||'')?link:undefined}
</script>
<template>
<section :class="['shelf',f.shelf]">
  <div class="filters" v-if="['book','film','music'].includes(f.shelf)">
    <input v-model="q" type="search" placeholder="搜索收藏" aria-label="搜索收藏"/>
    <select aria-label="分类" v-model="category"><option value="">全部分类</option><option v-for="k in kinds">{{k}}</option></select>
    <select aria-label="评分" v-model="score"><option value="">全部评分</option><option value="0">未评分</option><option v-for="n in 5" :value="String(n)">{{n}} 星</option></select>
    <select v-if="years.length" aria-label="年份" v-model="year"><option value="">全部年份</option><option v-for="y in years">{{y}}</option></select>
    <small>{{results.length}} / {{rows.length}}</small>
  </div>
  <div class="grid">
    <article v-for="item in results" :key="item.i" :data-row="item.i">
      <img v-if="safe(item.cover)" :src="item.cover" alt="" loading="lazy" referrerpolicy="no-referrer"/>
      <small v-if="item.date || item.state">{{[item.date,item.state].filter(Boolean).join(' · ')}}</small>
      <span v-if="item.icon">{{item.icon}}</span>
      <h3><a v-if="safe(item.link)" :href="safe(item.link)" target="_self" data-field="title">{{item.title}}</a><b v-else data-field="title">{{item.title}}</b></h3>
      <small>{{[item.author,item.category].filter(Boolean).join(' · ')}}</small>
      <p v-if="item.details" data-field="details">{{item.details}}</p>
      <p v-if="item.comment" data-field="comment">{{item.comment}}</p>
      <div v-if="item.tags"><em v-for="tag in item.tags.split(',')">{{tag.trim()}}</em></div>
      <div class="stars" v-if="item.rating" :aria-label="item.rating+' 星'">{{'★'.repeat(Math.max(0,Math.min(5,Number(item.rating))))}}</div>
    </article>
  </div>
  <p v-if="!results.length">没有符合条件的收藏。</p>
</section>
</template>
<style scoped>
.filters,.grid{display:flex;gap:10px;flex-wrap:wrap;margin:20px 0;align-items:center}
.filters input,select{background:var(--vp-c-bg-soft);border-radius:8px;padding:7px 11px;max-width:100%;font-size:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));align-items:stretch;gap:16px}
.book .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))}
article{border:1px solid var(--vp-c-divider);border-radius:14px;padding:18px;overflow-wrap:anywhere}
article:hover{border-color:var(--vp-c-brand-2)}
article span{font-size:24px}
article img{height:144px;width:100%;object-fit:contain;margin-bottom:12px}
article h3{font-size:16px;margin:5px 0;line-height:1.5;letter-spacing:0}
article a{text-decoration:none}
article p,small{font-size:14px;line-height:1.7;color:var(--vp-c-text-2);margin:6px 0}
em{display:inline-block;padding:2px 8px;font:12px/1.8 var(--vp-font-family-base);background:var(--vp-c-bg-soft);border-radius:6px;margin:6px 5px 0 0}
.stars{color:#b77913;letter-spacing:2px}
.timeline .grid{display:block;border-left:1px solid var(--vp-c-divider);padding-left:18px}
.timeline article{position:relative;margin:14px 0}
.timeline article:before{content:'';position:absolute;left:-24px;top:25px;background:#dfa32d;border-radius:50%;width:10px;height:10px}
</style>
