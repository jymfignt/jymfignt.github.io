<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { withBase } from 'vitepress'

const root = ref<HTMLElement>()
const player = ref<HTMLAudioElement>()
const settings = ref<HTMLButtonElement>()
const playing = ref(false)
const expanded = ref(false)
const hint = ref('')
const level = ref(18)
watch(hint,(value,_,cleanup)=>{
  if (!value) return
  const timer=setTimeout(()=>{hint.value=''},8500)
  cleanup(()=>clearTimeout(timer))
})
const prefix = 'jing:piano:'
let context: AudioContext | undefined
let gain: GainNode | undefined
let attempt = 0

function remember(key:string, value:string) {
  try { localStorage.setItem(prefix + key, value) } catch {}
}

function setLevel() {
  if (gain) gain.gain.setTargetAtTime(level.value / 100, gain.context.currentTime, 0.03)
  else if (player.value) player.value.volume = level.value / 100
  remember('volume', String(level.value))
}

function saveTime() {
  const time = player.value?.currentTime
  if (Number.isFinite(time)) {
    try { sessionStorage.setItem(prefix + 'time', String(time)) } catch {}
  }
}

function pause() {
  attempt++
  player.value?.pause()
  hint.value = ''
  remember('paused','yes')
  saveTime()
}

async function start(manual=false) {
  const el = player.value
  if (!el) return
  const id = ++attempt
  try {
    if (el.error) el.load()
    // Some mobile browsers ignore element.volume. Route through a gain node
    // only there, and wait for a deliberate tap before starting the context.
    if (context && context.state !== 'running') {
      if (!manual) { hint.value='开启音乐'; return }
      await context.resume()
      if (id !== attempt) return
    }
    await el.play()
    if (id !== attempt) return
    hint.value = ''
    if (manual) remember('paused','no')
  } catch (err) {
    if (id !== attempt) return
    hint.value = (err as Error).name === 'NotAllowedError' ? '开启音乐' : '重试播放'
  }
}

function outside(e:Event) {
  if (!root.value?.contains(e.target as Node)) expanded.value=false
}
function escape() {
  if (expanded.value) {
    expanded.value=false
    settings.value?.focus()
  }
}
onMounted(()=>{
  const el=player.value!
  let stopped=false
  try {
    stopped=localStorage.getItem(prefix+'paused')==='yes'
    const n=Number(localStorage.getItem(prefix+'volume') ?? '18')
    if (Number.isFinite(n) && n>=0 && n<=100) level.value=n
  } catch {}
  try {
    const t=Number(sessionStorage.getItem(prefix+'time'))
    if (t>0 && Number.isFinite(t)) el.currentTime=t
  } catch {}
  el.volume=0.18
  if (Math.abs(el.volume-0.18)>0.01 && window.AudioContext) {
    try {
      context=new AudioContext()
      gain=context.createGain()
      gain.gain.value=level.value/100
      context.createMediaElementSource(el).connect(gain).connect(context.destination)
    } catch { gain=undefined; context?.close(); context=undefined }
  }
  setLevel()
  document.addEventListener('pointerdown',outside)
  document.addEventListener('focusin',outside)
  window.addEventListener('pagehide',saveTime)
  if (!stopped) start()
})
onBeforeUnmount(()=>{
  attempt++
  saveTime()
  player.value?.pause()
  context?.close()
  document.removeEventListener('pointerdown',outside)
  document.removeEventListener('focusin',outside)
  window.removeEventListener('pagehide',saveTime)
})
</script>
<template>
  <div class="piano" ref="root" @keydown.esc="escape">
    <audio ref="player" :src="withBase('/audio/window-seat.mp3')" loop preload="none"
      @play="playing=true" @pause="playing=false" @error="playing=false;hint='重试播放'" />
    <button type="button" class="transport" :class="{playing}" :title="playing?'暂停 · 窗边座位':'播放 · 窗边座位'"
      :aria-label="playing?'暂停背景音乐':'播放背景音乐'" @click="playing ? pause() : start(true)">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
        <path v-if="playing" d="M6 4h4v16H6zM14 4h4v16h-4z"/>
        <path v-else d="M10 5v11.1a4.5 3.5 0 1 0 2 2.9V9l7-1.6V3z"/>
      </svg>
    </button>
    <button ref="settings" type="button" title="音乐音量" aria-label="音乐音量" :aria-expanded="expanded" @click="expanded=!expanded">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M4 9h3l5-4v14l-5-4H4z"/>
        <path v-if="level" d="M16 9q3 3 0 6M19 6q5 6 0 12"/>
        <path v-else d="m16 10 5 5m0-5-5 5"/>
      </svg>
    </button>
    <div class="panel" v-if="expanded">
      <label>窗边座位 · 钢琴 <output>{{level}}%</output>
        <input type="range" aria-label="背景音乐音量" min="0" max="100" v-model.number="level" @input="setLevel"/>
      </label>
    </div>
    <button v-else-if="hint && !playing" type="button" class="hint" @click="start(true)">{{hint}}</button>
  </div>
</template>
<style scoped>
.piano{position:relative;display:flex;align-items:center;flex:none;margin-left:8px;color:var(--vp-c-text-2)}
button{display:grid;place-items:center;width:32px;height:36px;border-radius:10px}
button:hover,.playing,button[aria-expanded=true]{color:var(--vp-c-brand-1);background:var(--vp-c-brand-soft)}
button:focus-visible,input:focus-visible{outline:2px solid var(--vp-c-brand-1)}
.panel,.hint{position:absolute;right:0;top:calc(100% + 4px);width:max-content;border:1px solid var(--vp-c-divider);background:var(--vp-c-bg-elv);color:var(--vp-c-text-1);box-shadow:var(--vp-shadow-1);font-size:13px;line-height:1.5;border-radius:12px;padding:12px;z-index:2}
.hint{padding:5px 12px;height:30px;font-size:12px}
.hint:hover{color:var(--vp-c-brand-1)}
output{float:right;font-variant-numeric:tabular-nums}
input{display:block;accent-color:var(--vp-c-brand-1);width:170px;height:26px;margin-top:6px;cursor:pointer}
@media(max-width:1100px){.piano{margin-left:0}.piano>button:not(.hint){width:29px}}
</style>
<style>
/* Leave room for both controls where the sidebar narrows the header. */
@media(min-width:960px) and (max-width:1060px){
  .VPNavBar.has-sidebar .VPNavBarSearch .DocSearch-Button-Keys{display:none}
  .VPNavBar.has-sidebar .VPNavBarSearch{padding-left:12px}
  .VPNavBar.has-sidebar .VPNavBarMenu .VPNavBarMenuLink{padding-inline:8px}
}
</style>
