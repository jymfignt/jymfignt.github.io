# jing · 站主编辑指南

## 现有 GitHub 账号即可使用

合并到 main 且 Pages 部署成功后，收藏 [编辑入口](https://jymfignt.github.io/?edit=1)。右下角可选择「编辑本页」或「＋ 写文章」。浏览器只记住工具栏开关，点「退出」关闭。网址参数只控制界面，任何人都可在本地试写，写入由 GitHub 仓库权限或下方站主服务控制。请不要给其他账号仓库写权限。

1. 编辑时读取 main 最新 Markdown。首页使用 YAML，请保留缩进、引号和分隔行。原有 HTML 和 Vue 组件请保留。不要粘贴不可信的网页代码。
2. 写文章时填入地址，如 first-note。第一行用 # 加空格写文章标题，文件会放在 docs/posts/。下次构建后侧栏和「更多文章」会自动更新。现有精选列表按原顺序保留。
3. 「预览」仅展示基础 Markdown。保存前可下载本地 .md 草稿，后续在相应页面导入。关闭或刷新页面不会自动保存。公开仓库的 Git 历史可见，勿提交隐私信息。
4. 点「复制全文」→「打开 GitHub」。确认路径和 main，编辑旧页面时先核对他人或另一台设备的修改，再将编辑区全文替换为剪贴板内容。检查差异并提交。若选择分支，合并到 main 后才会部署。
5. 到 [Actions](https://github.com/jymfignt/jymfignt.github.io/actions) 查看构建。合并前本地预览可运行 npm install 和 npm run docs:dev，访问终端给出的地址并加 ?edit=1。注意编辑器始终读取正式 main，发布针对正式站。

## 可选的站内直接发布

以下步骤需要站主的 GitHub 和 Cloudflare 账号。未配置时不显示登录和直接发布按钮。该服务只接受正式域名的请求。不要把密钥放到仓库、前端、聊天或 VITE_ 变量。

1. 在 Cloudflare Workers 创建模块 Worker，使用本目录 worker.mjs，记录 HTTPS 源地址，不含路径和末尾斜线。
2. 在 GitHub Settings → Developer settings → GitHub Apps 创建仅本人可安装的 GitHub App。Homepage 填正式站，Callback URL 填 Worker 源地址加 /callback。关闭 Webhook，仓库权限仅 Contents 读写和默认 Metadata 读取，仅安装到 jymfignt.github.io。创建 Client secret，无需生成私钥。
3. 在 Worker 设置 CLIENT_ID 为应用的 Client ID。将 CLIENT_SECRET 与 SESSION_KEY 分别作为加密 Secret。SESSION_KEY 在个人设备用 openssl rand -base64 32 生成。部署 Worker。不要记录请求正文、授权头或回调参数。
4. 在仓库根目录添加 .env.production，其中只放 VITE_EDITOR_ORIGIN=https://实际的Worker域名 这一行。若该文件被忽略，可改在 Pages 构建步骤的 env 中配置同名公开变量。重建网站。
5. 正式站打开编辑入口 → 站主登录，允许弹窗。授权后页面仅在内存保留一小时有效的加密会话，刷新或退出清除本地会话。退出不会立即吊销已签发的凭据。紧急撤销可撤回 GitHub 授权并轮换 SESSION_KEY。
6. 发布前确认目标路径和正文。服务按固定 GitHub 用户 ID 核验，限制写入 docs/index.md 和 posts、projects、arts 下的 Markdown。新建限 posts。更新必须匹配原始 SHA。发生冲突时先下载草稿并重新读取，不覆盖最新版本。提交成功不等于部署完成。

运行 node editor/worker.test.mjs 测试模拟授权和写入。真实 OAuth 回调和 Pages 部署需在配置后验证。首次测试请选择本来就准备公开的文章。
