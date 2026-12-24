import {ref,watch,computed,onUnmounted} from 'vue'
const prefix='jing:draft:'
export function useDrafts(text,original,slug,path,sha,busy,status){
  const id=ref(''), drafts=ref([]), note=ref(''), progress=ref('')
  const size=computed(()=>new TextEncoder().encode(text.value).length)
  function list(){
    try{
      drafts.value=Object.keys(localStorage).filter(k=>k.startsWith(prefix)).flatMap(k=>{
        try{return [{...JSON.parse(localStorage.getItem(k)),key:k}]}catch{return []}
      }).sort((a,b)=>b.time-a.time)
    }catch{note.value='本地存储不可用，请下载草稿'}
  }
  function drop(k){
    try{localStorage.removeItem(k)}catch{note.value='无法清除本地草稿'}
    list()
  }
  function save(){
    if(!id.value || busy.value) return
    if(text.value===original.value && !slug.value) {drop(id.value); note.value=''; return}
    try{
      localStorage.setItem(id.value,JSON.stringify({text:text.value,slug:slug.value,path:path.value,sha:sha.value,time:Date.now()}))
      note.value='已存本机'
    }catch{note.value='未保存，请下载草稿'}
  }
  function begin(d){
    list()
    id.value=d?.key || prefix+(path.value || crypto.randomUUID())
    note.value=''
    const saved=d || drafts.value.find(x=>x.key===id.value)
    if(saved){
      if(saved.sha!==sha.value){
        id.value=prefix+crypto.randomUUID()
        status.value='线上版本已变化，旧稿保留在草稿箱，可下载对照。'
      } else if(d || confirm('发现本机草稿，恢复吗？')){
        slug.value=saved.slug
        text.value=saved.text
        note.value='已恢复草稿'
      } else id.value=prefix+crypto.randomUUID()
    }
  }
  watch([text,slug],save,{flush:'sync'})
  let generation=0
  async function track(file,blob){
    const run=++generation
    progress.value='已提交 · 等待构建'
    const api='https://api.github.com/repos/jymfignt/jymfignt.github.io'
    let commit
    for(let n=0;n<13;n++){
      await new Promise(done=>setTimeout(done,n?12000:4000))
      if(run!==generation)return
      try{
        if(!commit){
          const changes=await (await fetch(api+'/commits?sha=main&per_page=1&path='+encodeURIComponent('docs/'+file),{cache:'no-store'})).json()
          const latest=await (await fetch(api+'/contents/docs/'+file+'?ref='+changes[0].sha)).json()
          if(latest.sha!==blob) break
          commit=changes[0].sha
        }
        const data=await (await fetch(api+'/actions/runs?event=push&head_sha='+commit,{cache:'no-store'})).json()
        const job=data.workflow_runs.find(j=>j.name==='Deploy VitePress to GitHub Pages')
        if(run!==generation)return
        if(!job)continue
        if(job.conclusion){progress.value=job.conclusion==='success'?'部署成功 · 刷新查看':'部署未成功 · 查看日志';return}
        progress.value=job.status==='queued'?'等待构建':'构建部署中'
      }catch{break}
    }
    if(run===generation)progress.value='在 Actions 查看部署'
  }
  onUnmounted(()=>generation++)
  return {id,list,begin,drafts,note,size,drop,track,progress}
}
