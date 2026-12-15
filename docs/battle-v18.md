# 并肩作战与手机测试

## 上手

在「仙缘 → 首领 → 五人试阵」开启试阵。主角与沈清霜、苏晚棠、秦岳、姬如焰迎战混沌天龙。试阵会用相同配置自动重新开始，最长 15 分钟，点「结束并看报告」可以提前结束。试阵暂停五分钟无操作省电，结束后沿用原设置。正式队伍、战斗回合、奖励和首领次数由原存档单独管理。秘境挂机照常结算。

在「洞府设置 → 画质与省电」可以改用 Canvas、重试 PixiJS 或调整帧率、画质和震屏。对比两次测试时，请保持同一画质、倍速、亮度和浏览器，先保存前一次的读数。自动画质可能根据设备负荷降档，报告会分开显示。

## 实现

| 版本 | 入口与职责 |
| --- | --- |
| V18.0 | `landscape.js` 提供帧时钟、窗口尺寸和画质。`src/pixi/renderer.ts` 持有同一个 WebGL 渲染器和画布，`ensemble.ts` 绘制组队显示列表，`alliance.js` 为两种渲染路径提供相同的图层与坐标。 |
| V18.1 | `motion.js` 共用英雄姿势、进度和动作时长。常速组队动作 867 ms，快进 300 ms。攻击后给反击、受击和复位预留时间。倒地、复苏、冰封和格挡读取实际战况。 |
| V18.2 | `alliance.js` 按 20 名角色的招式选择图形、颜色与轨迹，按羁绊和首领切换效果。命中震动只作用于战场，快进和减少动态效果时关闭。`combat-fx.js` 增加神凰与道侣救援反馈。 |
| V18.3 | `src/pixi/director.ts` 管理场景进出、后台暂停、恢复和回合事件。结束后停止持续绘制，离场释放纹理，空闲一分钟回收渲染器。旧场景的清理函数不能卸载新场景。 |
| V18.4 | 普通秘境与组队共用背景、角色和图集缓存。保留最近 8 组秘境敌人图集、8 张组队专用图集，按需裁出姿势。像素密度随屏幕和档位调整，受 2048 × 1536 边长和 150 万像素上限共同约束。 |
| V18.5 | `src/combat/dungeon.ts` 计算常规伤害，`round.ts` 处理盟友行动、敌方反击和状态变化，`src/affinity/party.ts` 负责开战、每日次数和唯一结算。显示层只接收本轮增量，不把临时事件写入存档。 |
| V18.6 | `src/pixi/monitor.ts` 按场景、画质、模式、帧率上限和速度分组统计。`friends.js` 保留战场、血条及按钮节点，只更新有变化的内容。 |

## 怎样读报告

- FPS 为有效采样区间内的实际绘制频率。P95 为 95% 帧间隔不超过的毫秒数，慢帧指间隔超过 50 ms 的帧。暂停、后台、弹窗遮挡、减少动态效果、省电及加载中的画面不计入正常采样，超过 1.5 秒的间隔按中断处理。整次经过时间可能比有效样本长。
- 纹理数值依据当前 PixiJS 场景中去重后的宽 × 高 × 4 字节定期采样估算，不含驱动、后备缓冲及浏览器解码缓存。浏览器支持时另列 JS 堆采样首值、末值及峰值。以上都不能代替系统的进程内存读数。
- 整机电量由浏览器允许读取时显示，接通充电时不计算耗电差。设备不提供的指标保持缺省。页面不上传性能记录。
- 测试时固定亮度、网络和环境温度，避免边充边测。可选用已连接的 Android 测试机，在电脑运行 `npm run test:phone -- 15`，每 30 秒通过 adb 读取一次电池状态。输出 JSON 行包含经过秒数、电量百分比和电池温度，汇总给出最高温度、温差、整机电量下降百分点。充电、读数上涨或供电状态不明时，下降值为空。脚本不改变设备设置。电池温度与外壳、处理器温度需分别解读。
- Android 采样参考 [dumpsys](https://developer.android.com/tools/dumpsys) 与 [BatteryService](https://android.googlesource.com/platform/frameworks/base/+/android16-qpr2-release/services/core/java/com/android/server/BatteryService.java)。

## 可复现检查

在根目录安装锁定依赖，离屏图形测试另用 `tests/gpu` 的锁定依赖。执行下列命令。

```sh
npm run build
npm test
GAME_DIST="$PWD/dist" npm test
npm run test:soak
ANGLE_DEFAULT_PLATFORM=swiftshader npm run test:trial
ANGLE_DEFAULT_PLATFORM=swiftshader npm run test:graphics
npm run size
```

- `tests/combat-equivalence.cjs` 可以接收另一个源码目录。基线取自 [V17.0](https://github.com/subved/xiuxian-web-game/commit/6d1062fc4b95113acc007f15872744a6dafa216e)。70 组固定种子挂机、280 场战斗、1,862 个组队和切磋回合的战况及存档摘要必须一致。
- `tests/scenes.test.cjs` 用受控时钟检查 30 和 60 帧设置的快进与常速。相同九回合战斗中八次有效反击都应在下一轮前出现。还检查试阵隔离、15 分钟自动停止、缓存上限、动态密度、暂停切页和报告。
- `tests/gpu/alliance.cjs` 使用软件 WebGL，在同一上下文依次绘制组队、切磋和秘境。对照 Canvas 像素，检查 144 个独立姿势及离场资源回收。带 `--capture` 参数可更新本文配图。
- `tests/soak.cjs` 模拟两小时秘境挂机，观察 Node 堆和页面节点。自动化检查用于识别回归。云端浏览器在只绘制纯色矩形时也观察到约 1 Hz 的刷新频率，不能用来评估手机帧率、温度或续航。发布时尚未接入实体手机。
