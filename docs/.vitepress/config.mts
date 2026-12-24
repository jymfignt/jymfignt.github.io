import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, createContentLoader } from 'vitepress'
import { generateSidebar } from 'vitepress-sidebar'

export default defineConfig({
  title: 'jing',
  description: "Computer Science & Technical Notes",
  lang: 'zh-CN',
  sitemap: { hostname: 'https://jymfignt.github.io' },
  transformHead({pageData}) {
    const path = pageData.relativePath.replace(/(\/|^)index\.md$/, '$1').replace(/\.md$/, '.html')
    const url = 'https://jymfignt.github.io/' + path
    return [
      ['link', {rel:'canonical',href:url}],
      ['meta',{property:'og:title',content:pageData.title || 'jing'}],
      ['meta',{property:'og:url',content:url}],
      ['meta',{property:'og:description',content:pageData.description || 'jing · 计算机科学与技术笔记'}]
    ]
  },
  async buildEnd(site) {
    const list = await createContentLoader('posts/*.md',{includeSrc:true}).load()
    const xml = (v:string) => v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    const items = list.filter(p=>!/^\/posts\/(hello|learning)(\.html)?$/.test(p.url)).map(p=>{
      const link = xml('https://jymfignt.github.io'+p.url)
      const title = xml(p.frontmatter.title || p.src?.match(/^# (.+)/m)?.[1] || p.url)
      return '<item><title>'+title+'</title><link>'+link+'</link><guid>'+link+'</guid></item>'
    })
    writeFileSync(join(site.outDir,'feed.xml'),'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>jing</title><link>https://jymfignt.github.io/</link><description>技术文章</description>'+items.join('')+'</channel></rss>')
  },
  head: [['link',{rel:'alternate',type:'application/rss+xml',href:'/feed.xml',title:'jing RSS'}], ['link', { rel: 'icon', type: 'image/png', href: '/favicon.png' }]],
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '作品集', link: '/projects/' },
      { text: '技术文章', link: '/posts/hello' },
      { text: '文艺角 ☕', link: '/arts/' },
      { text: '探索', items: [
        {text:'Lab · 实验室',link:'/projects/lab'},
        {text:'Now · 近况',link:'/projects/now'},
        {text:'Timeline · 时间线',link:'/projects/timeline'},
        {text:'个人履历',link:'/projects/profile'},
        {text:'RSS',link:'/feed.xml',target:'_blank'}
      ] },
      { text: 'English', link:'/projects/en' }
    ],
    // 自动扫描 posts 和 projects 文件夹生成左侧目录
    sidebar: {
      ...generateSidebar([
        {
          documentRootPath: '/docs',
          scanStartPath: 'posts',
          resolvePath: '/posts/',
          useTitleFromFileHeading: true, // 自动提取文章里的 # 标题作为侧边栏名字
          sortMenusByFrontmatterOrder: true
        },
        {
          documentRootPath: '/docs',
          scanStartPath: 'projects',
          resolvePath: '/projects/',
          useTitleFromFileHeading: true,
          sortMenusByFrontmatterOrder: true
        }
      ]),
      '/arts/': [{
        text: '文艺角',
        items: [
          { text: '总览', link: '/arts/' },
          { text: '书籍与小说', link: '/arts/books' },
          { text: '影视与观后感', link: '/arts/reviews' },
          { text: '诗歌与摘抄', link: '/arts/poems' },
          { text: '音乐与旋律', link: '/arts/music' }
        ]
      }]
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/jymfignt' }
    ],
    search: {
      provider: 'local'
    }
  }
})
