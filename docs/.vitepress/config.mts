import { defineConfig } from 'vitepress'
import { generateSidebar } from 'vitepress-sidebar'

export default defineConfig({
  title: 'jing',
  description: "Computer Science & Technical Notes",
  lang: 'zh-CN',
  head: [['link', { rel: 'icon', type: 'image/png', href: '/favicon.png' }]],
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '作品集', link: '/projects/' },
      { text: '技术文章', link: '/posts/hello' },
      { text: '文艺角 ☕', link: '/arts/' }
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
