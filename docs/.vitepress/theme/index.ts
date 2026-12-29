import Piano from './Piano.vue'
import Shelf from './Shelf.vue'
import DefaultTheme from 'vitepress/theme'
import { useData } from 'vitepress'
import { h, defineAsyncComponent, onMounted, ref } from 'vue'
import './custom.css'

const Editor = defineAsyncComponent(() => import('./Editor.vue'))
const curated = new Set(['hello','learning','2026-11-github-actions','cityhub-cache','fortran-python-validation'])

export default {
  extends: DefaultTheme,
  enhanceApp({app}: any) { app.component('Shelf', Shelf) },
  Layout: {
    setup() {
      const { page, theme } = useData()
      const tools = ref(false)
      onMounted(() => {
        tools.value = new URLSearchParams(location.search).get('edit') === '1'
        try { tools.value ||= localStorage.getItem('jing:tools') === '1' } catch {}
      })
      return () => h(DefaultTheme.Layout, null, {
        'nav-bar-content-after': () => h(Piano),
        'layout-bottom': () => tools.value ? h(Editor) : null,
        'doc-after': () => {
          if (page.value.relativePath !== 'posts/hello.md') return
          const posts = theme.value.sidebar['/posts/'].items.filter(
            (p: { link?: string }) => p.link && !curated.has(p.link)
          )
          if (posts.length) return h('div', {class:'vp-doc'}, [
            h('h2', '更多文章'),
            h('ul', posts.map((p: { link:string, text:string }) =>
              h('li', [h('a', {href:'/posts/' + p.link + '.html'}, p.text)])))
          ])
        }
      })
    }
  }
}
