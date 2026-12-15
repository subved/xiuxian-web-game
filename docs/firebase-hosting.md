# 云岫问仙 · Firebase Hosting

项目 ID 和 Hosting 站点均为 `yunxiu-wenxian`，正式入口为 https://yunxiu-wenxian.web.app/ 。源代码使用 GitHub 上的 `subved/xiuxian-web-game`。发布时只上传 `dist`，不会部署 Firestore 规则、删除存档或改动旧站。

## 首次发布

用有权管理项目的 Google 账号[打开 Cloud Shell](https://shell.cloud.google.com/cloudshell/editor?project=yunxiu-wenxian&cloudshell_git_repo=https%3A%2F%2Fgithub.com%2Fsubved%2Fxiuxian-web-game.git&cloudshell_git_branch=main&cloudshell_print=docs/cloud-shell.txt)，确认仓库和分支，在项目根目录运行以下命令。首次使用时 Google 会要求授权。无需把验证码、密钥或会话信息交给他人。

```sh
bash scripts/firebase-first.sh
```

脚本核对 Google Cloud 项目编号，检查目标站点，必要时创建同名 Hosting 站点，再执行构建、测试、正式发布和校验。若当前环境没有 Firebase 发布身份，请先通过官方 Firebase CLI 完成登录。已经配置好的设备可以直接运行 `npm run deploy`。要求 Node.js 22.12 以上，建议使用 Node.js 24。

## 后续更新

如需要 GitHub 自动发布，在仓库已启用发布工作流的前提下，由项目管理员单独运行 `bash scripts/authorize-hosting.sh`。也可以首次直接使用 `bash scripts/firebase-first.sh --auto`。首次发布先于自动化设置，后者失败不影响已发布的版本。

- 自动发布用 Google Cloud Workload Identity Federation 换取短期身份。仅允许仓库编号 1495653984、所有者编号 11721614 的 `main` 分支指定工作流发起推送发布或手工重跑。请保护该分支及工作流的写入权限。
- 配置脚本会启用身份相关 API、创建专用身份池、服务账号和发布角色。仅包含 Hosting 读取与更新、项目读取及服务使用所需权限，不创建长期密钥。若项目政策或结算设置不允许启用这些服务，可继续手动发布。脚本不会开启计费。
- 网页发布完成后，核对线上首页、登录模块、主程序、离线结算、试玩版、对比页等文件摘要。只想核对本机已有构建时可运行 `npm run verify:hosting`。发布失败时保留旧存档与上一次可用构建，检查错误后重新运行。
- 若要暂停自动发布，在 GitHub Actions 中禁用 Firebase Hosting 工作流，或在 Google Cloud 中停用专用发布身份。

## 存档权限

网站发布与数据库权限分开管理。Google 登录使用同一 Firebase 项目，首次启用云存档时需核对默认 Firestore 数据库的 [yunxiuSaves 规则](../firestore.rules)。已有其他集合时仅合并本游戏规则，避免覆盖原有授权。使用独立测试角色验证两个账号之间不能互读，并确认跨设备上传、读取和冲突提示。
