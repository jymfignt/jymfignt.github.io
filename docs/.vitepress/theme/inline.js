import {load,dump,JSON_SCHEMA} from 'js-yaml'

// Bind only fields which still match the deployed page. Preserve unedited Markdown.
export function bindPage(source, change) {
  const match=source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  const data=match ? load(match[1],{schema:JSON_SCHEMA}) : {}
  const lines=source.slice(match?.[0].length||0).split('\n')
  let prefix=match?.[0]||''
  const restore=[]
  function bind(el, value, write){
    if (!el || !value || el.textContent.trim()!==value.trim())return
    const previous=el.textContent
    el.setAttribute('contenteditable','plaintext-only')
    el.setAttribute('data-jing-edit','')
    const update=()=>{
      write(el.textContent.replace(/[\r\n]+/g,' '))
      change(prefix+lines.join('\n'))
    }
    const block=e=>e.preventDefault()
    const key=e=>{if(e.key==='Enter' && !e.isComposing){block(e);el.blur()}}
    el.addEventListener('input',update)
    el.addEventListener('click',block)
    el.addEventListener('keydown',key)
    restore.push(()=>{
      el.removeAttribute('contenteditable')
      el.removeAttribute('data-jing-edit')
      el.removeEventListener('input',update)
      el.removeEventListener('click',block)
      el.removeEventListener('keydown',key)
      el.textContent=previous
    })
  }
  function field(el,obj,k){
    if(typeof obj?.[k]!=='string')return
    bind(el,obj[k],v=>{
      obj[k]=v
      prefix='---\n'+dump(data,{schema:JSON_SCHEMA,noRefs:true,lineWidth:-1})+'---\n'
    })
  }
  for(const k of ['name','text','tagline']){
    const node=document.querySelector('.VPHero .'+k)
    field(node?.querySelector('.clip')||node,data?.hero,k)
  }
  document.querySelectorAll('.VPFeatures .VPFeature').forEach((item,i)=>{
    for(const k of ['title','details'])field(item.querySelector('.'+k),data?.features?.[i],k)
  })
  document.querySelectorAll('.shelf [data-row]').forEach(item=>{
    item.querySelectorAll('[data-field]').forEach(el=>field(el,data?.records?.[item.dataset.row],el.dataset.field))
  })
  document.querySelectorAll('.VPDoc .vp-doc > div > :is(h1,h2,h3,p)').forEach(el=>{
    if(el.children.length && !(el.children.length===1 && el.firstElementChild.matches('.header-anchor')))return
    const value=el.firstChild?.textContent?.trim()
    if(!value)return
    const i=lines.findIndex(line=>line.replace(/^#+ +/,'').trim()===value)
    if(i<0||lines.filter(line=>line.replace(/^#+ +/,'').trim()===value).length!==1)return
    const lead=lines[i].match(/^#+ +/)?.[0]||''
    const target=document.createElement('span')
    const node=el.firstChild
    node.replaceWith(target)
    target.textContent=node.textContent
    const count=restore.length
    bind(target,value,v=>{lines[i]=lead+v.replace(/[<>]/g,c=>c==='<'?'&lt;':'&gt;')})
    if(count===restore.length)target.replaceWith(node)
    else restore.push(()=>target.replaceWith(node))
  })
  return restore.length ? ()=>restore.forEach(fn=>fn()) : null
}
