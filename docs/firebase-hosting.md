# 云岫问仙 · Firebase Hosting

项目 ID 和 Hosting 站点均为 `yunxiu-wenxian`，正式入口为 https://yunxiu-wenxian.web.app/ 。源代码使用 GitHub 上的 `subved/xiuxian-web-game`。首次上线需分别发布网页和存档权限。日常更新只上传 `dist`，不修改数据库规则、玩家存档或旧站。

## 首次发布

用有权管理项目的 Google 账号[打开 Cloud Shell](https://shell.cloud.google.com/cloudshell/editor?project=yunxiu-wenxian&cloudshell_git_repo=https%3A%2F%2Fgithub.com%2Fsubved%2Fxiuxian-web-game.git&cloudshell_git_branch=main&cloudshell_print=docs/cloud-shell.txt)，确认仓库和分支，在项目根目录运行以下命令。首次使用时 Google 会要求授权。无需把验证码、密钥或会话信息交给他人。

```sh
bash scripts/firebase-first.sh
```

脚本核对 Google Cloud 项目编号，检查目标站点，必要时创建同名 Hosting 站点，再执行构建、测试、正式发布和校验。若当前环境没有 Firebase 发布身份，请先通过官方 Firebase CLI 完成登录。已经配置好的设备可以直接运行 `npm run deploy`。要求 Node.js 22.12 以上，建议使用 Node.js 24。

## 首次启用云存档

网页能打开、Google 已登录，云端却提示「该账号没有存档读写权限」时，先检查默认数据库是否已发布 [firestore.rules](../firestore.rules)。若网页已上线，跳过首次发布脚本即可。

使用管理该项目的账号在上述 Cloud Shell 仓库根目录运行以下命令。它会替换默认数据库的整套规则，适用于本游戏专用且仍使用初始规则的项目。如果控制台中另有自定义规则，请先合并 `/yunxiuSaves/{uid}` 这一段，保留原有业务的权限。

```sh
npx --yes --package=firebase-tools@15.40.0 firebase deploy --only firestore:rules --project yunxiu-wenxian
```

1. 看到 `Deploy complete!` 后稍等一分钟。在原设备打开「设置与存档」，先导出 JSON，再进入云端存档点「刷新进度」。
2. 比对两侧角色，若云端还没有角色，选择「上传本机」并确认。出现云端版本号后，在另一台设备用同一 Google 账号核对该版本号和角色。
3. 若仍被拒绝，核对 Firebase 项目、默认数据库、最新已发布规则和 App Check 强制执行状态，不要开放公共读写。保留本机数据和导出的备份。

## 后续更新

如需要 GitHub 自动发布，在仓库已启用发布工作流的前提下，由项目管理员单独运行 `bash scripts/authorize-hosting.sh`。也可以首次直接使用 `bash scripts/firebase-first.sh --auto`。首次发布先于自动化设置，后者失败不影响已发布的版本。

- 自动发布用 Google Cloud Workload Identity Federation 换取短期身份。仅允许仓库编号 1495653984、所有者编号 11721614 的 `main` 分支指定工作流发起推送发布或手工重跑。请保护该分支及工作流的写入权限。
- 配置脚本会启用身份相关 API、创建专用身份池、服务账号和发布角色。仅包含 Hosting 读取与更新、项目读取及服务使用所需权限，不创建长期密钥。若项目政策或结算设置不允许启用这些服务，可继续手动发布。脚本不会开启计费。
- 网页发布完成后，核对线上首页、登录模块、主程序、离线结算、试玩版、对比页等文件摘要。只想核对本机已有构建时可运行 `npm run verify:hosting`。发布失败时保留旧存档与上一次可用构建，检查错误后重新运行。
- 若要暂停自动发布，在 GitHub Actions 中禁用 Firebase Hosting 工作流，或在 Google Cloud 中停用专用发布身份。

数据库规则只有在存档结构或权限要求变化时才需单独审核和发布。使用独立测试角色验证两个账号之间不能互读，并确认跨设备上传、读取和冲突提示。
