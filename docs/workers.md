# Cloudflare Pages 静态资源线路

V20.48 使用 [yunxiu-wenxian-assets 的正式清单](https://yunxiu-wenxian-assets.pages.dev/line.json)。它只分发已校验的资源，根路径没有游戏首页。旧 Workers 项目不参与测速、选择和故障重试。更新镜像请使用 Pages 的项目。

## 同步新版本

每次正式发布《云岫问仙》时，默认同步更新两条 Firebase 线路和线路二的 Cloudflare Pages 生产项目 `yunxiu-wenxian-assets`。线路二仅分发同版本的静态资源，发布包不含玩家存档。推送到 `main` 会自动发布 Firebase，Pages 使用直接上传。先在同一份准备发布的代码上构建镜像。

```sh
npm ci
npm run build:pages
node scripts/check-hosting.mjs local
```

仅发布 `build/pages-assets/` 下的内容。可在 [Workers 与 Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) 进入 `yunxiu-wenxian-assets`，选择 Create deployment 和 Production，上传 ZIP 并确认发布。ZIP 根层需有 `_headers`、`line.json`、`art/` 和 `pack/`。不要打包上级目录、源码、账号配置、Firebase SDK 或 HTML。

也可在已获项目授权的本机运行以下命令。

```sh
npx wrangler pages deploy build/pages-assets --project-name yunxiu-wenxian-assets --branch main
```

发布后运行 `node scripts/verify-mirror.mjs`。脚本会检查正式清单、每个文件的 SHA-256、跨域响应头和响应类型。核对无误后发布同一版 Firebase。两边版本暂时不同步时，面板暂停使用 Pages，Firebase 可独立提供游戏。

## 换线和回退

1. 从任一正式入口打开游戏。首次加载不等待测速，随后后台并行核对各站版本。Pages 还需通过资源清单指纹比对。各站下载相同的 44,862 字节图片，按下载耗时从低到高排序，同分时依次优先线路一、二、三。测速不携带登录凭据。
2. 在「洞府设置 → 切换线路」中查看实际使用的线路与固定偏好。缓存只保存线路偏好、排序、时间和构建指纹，不保存角色数据。网络类型变化、恢复联网或主动重测会刷新结果。开启省流量模式或 2G 时可手动测速。
3. 进入秘境核验战斗引擎。仅 `/art/` 和 `/pack/` 清单内的公开资源可使用 Pages，浏览器验证文件完整性。故障时自动尝试后续线路，30 秒内暂避失败来源。自动模式在首次资源失败且尚未进入游戏时，最多每分钟自动重载一次。选角和游戏进行中不会自动刷新。
4. 旧的 Firebase 数字偏好保持原域名，旧 Workers 数字偏好改为自动。若要临时停用 Pages，可将 `scripts/mirror.mjs` 中的 `cloudflareOrigin` 改为空字符串后重新发布 Firebase。客户端拒绝玩家提供的镜像地址。
