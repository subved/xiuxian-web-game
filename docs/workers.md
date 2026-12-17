# Cloudflare Workers 静态资源线路

使用一个只含静态文件的 Worker。Firebase 仍提供网页、线路设置、登录、存档和网络测速。没有配置 Workers 域名时只显示两条 Firebase 线路。测试页继续通过本地 Vite 提供。

## 更新当前项目

生产项目为 `yunxiu-assets`，可从[资源清单](https://yunxiu-assets.sbw412488869.workers.dev/line.json)查看当前版本和指纹。首次部署采用控制台直接上传，Firebase 的自动发布不会同步更新这个 Worker。每次游戏版本或资源变化都要更新资源清单并部署，未同步时游戏会暂停提供线路三。

1. 在待发布的同一提交上运行 `npm ci` 和 `npm run build:workers`。已登录对应 Cloudflare 账号的开发机可直接运行 `npx wrangler deploy`，它会调用相同的构建命令。
2. 使用控制台时进入已有项目的 **New deployment**，上传 `build/worker-assets` 目录内容。若用 ZIP，根层应包含 `_headers`、`line.json`、`art/` 和 `pack/`。HTML handling 和 Not found handling 均选 `none`。
3. 运行 `node scripts/verify-mirror.mjs https://yunxiu-assets.sbw412488869.workers.dev`，核对所有文件。首次访问根路径返回 404 属正常行为，游戏网页仍从 Firebase 打开。

## 连接 Git 或新建项目

1. 在 [Cloudflare Workers 与 Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) 打开现有 Worker 的构建设置，或为新环境创建 Worker，连接 GitHub 的 `subved/xiuxian-web-game`。生产分支选 `main`，根目录选仓库根目录。GitHub 只需授权这个仓库。
2. 项目名用 `yunxiu-assets`，Node.js 选 24。构建命令留空，部署命令用 `npx wrangler deploy`。`wrangler.jsonc` 中的自定义构建命令会执行 `npm run build:workers`。不要把整个仓库或 Firebase 的 `dist` 上传到 Workers。
3. 也可在已登录 Cloudflare 的本机执行 `npm ci` 和 `npx wrangler deploy`。仅本机部署时，每次更新正式版需同步部署资源。不要把令牌或账户凭据写进仓库。
4. 部署后复制正式的 `https://yunxiu-assets.<账户子域>.workers.dev` 地址。在该地址后追加 `/line.json`，应返回当前版本和资源指纹。根路径没有游戏页面，返回 404 是预期行为。

## 验证并启用

运行 `npm run build:workers`。将 Workers 正式地址作为唯一参数传给 `node scripts/verify-mirror.mjs`。脚本会比较远端清单、跨域响应头、资源内容和本地构建结果。

校验成功后，把 `scripts/mirror.mjs` 中的 `cloudflareOrigin` 填为上述 HTTPS 地址，不带路径或末尾斜线。向 `main` 提交这一项修改后，原有工作流会重新发布 Firebase 正式版。连接同一仓库的 Workers Builds 会随分支更新。若想停用，将该值恢复为空字符串并重新发布。

## 玩家端验证

- 保持原网址，在「洞府设置 → 切换线路」中测试。校验通过后对三个来源分别下载同一张游戏图片，计时不包含版本检查。独立网络测速页仍用于对照两个 Firebase 首页。
- 选择「线路三」后，刷新并进入秘境。检查网址、角色和本机存档保持不变。只有本次发布的图片、样式、游戏脚本和结算线程可以走 Workers，跨域请求不带凭据。首个网页请求仍要能访问 Firebase。
- 版本或指纹不符时禁用第三条线路。资源下载超时、响应类型错误或浏览器的 SHA-256 校验失败时，当前资源改由原站提供，随后 30 秒暂用原站。重新发布后可打开线路面板重新测速。
