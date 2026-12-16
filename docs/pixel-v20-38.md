# 云影流光 · V20.38

## 同心仙府

[查看 V20.39 的仙府男修重绘](garden-v20-39.md)

「仙缘 → 仙府」沿用竹影小筑、听雪阁和海棠轩。两人占庭院的比例和脚底高度保持一致，略微拉开了两人的距离。右侧人物由界面水平翻转。

![男女主角与 21 位道侣](https://github.com/subved/xiuxian-web-game/blob/ad1f24d8bcb025f8625e90cda19a3a8c39e4cde2/art/bonds/garden.webp)

上一版每格 360 × 360，其中身体沿用 120 × 120 的三倍放大结果，侧脸另有较细的笔触。这次将整个人物按 192 × 192 统一重绘。眉眼、鬓发、指尖、手持物和衣褶都落在同一张网格上。仙缘立绘及表情设置沿用原版。

| 行 | 第一列 | 第二列 | 第三列 | 第四列 |
| --- | --- | --- | --- | --- |
| 1 | 男修 | 女修 | 沈清霜 | 顾长歌 |
| 2 | 苏晚棠 | 江蓠 | 叶红绫 | 秦岳 |
| 3 | 洛凝月 | 谢听澜 | 姬如焰 | 陆离 |
| 4 | 白九璃 | 宁无心 | 花知意 | 云梦瑶 |
| 5 | 慕容雪 | 墨无涯 | 萧无尘 | 司命 |
| 6 | 敖玄 | 林凡 | 许青筠 | 留空 |

## 战斗图集

每张图都使用透明背景，山水、天气、剑光、阵法与伤害数字继续单独绘制。可在「洞府设置 → 演武观景」里选择对手和招式，切换 0.5、1、3 倍速对照。切换「全身动作」或「圆形头像」不会改动仙府形象。

| 对象 | 每格像素 | 姿势数 | 排列 |
| --- | --- | ---: | --- |
| [男修](../art/dot/h0.webp)及[女修](../art/dot/h1.webp) | 128 × 128 | 64 | 每人 4 列 8 行，含剑招、招架、待机、结印与倒地 |
| [仙缘同伴](../art/dot/c0.webp) | 96 × 96 | 126 | 每人一行，待机、蓄力、前冲、出击、收势、受击 |
| [普通妖兽及精英](../art/dot/m0.webp) | 80 × 80、96 × 96 | 306 | 使用 96 像素间距，普通妖兽居中取图，四边各留 8 像素 |
| [秘境首领](../art/dot/l35.webp) | 160 × 160 | 30 | 10 位首领各自一张，含待机、出击、受击 |
| [组队首领](../art/dot/b6.webp) | 192 × 192 | 33 | 8 名对手共 11 种形态，其中朱雀 2 种，天龙 3 种 |
| [出战灵宠](../art/dot/pets.webp) | 64 × 64 | 27 | 每只连续三格，出战时朝向敌方 |

### 朱雀涅槃与天龙狂暴

![焚天朱雀的常态及涅槃](../art/dot/b2.webp)

![混沌天龙的常态与两次狂暴](../art/dot/b6.webp)

### 动作与显示

主角的普攻在命中时伸剑，法术采用较短的前移距离，结印后抬手。三倍速时根据 15、30、60 帧的刷新间距保留出招姿势。受击回正时直接收招，完全被护盾吸收的攻击不触发妖兽受伤闪光。倒地、施救和消散共用原有动作时钟。三倍速时，秘境每 350 毫秒结算一回合，其中动作播放 303 毫秒，余下 47 毫秒用于回正。组队的动作播放时长为 300 毫秒。

[Canvas 与 PixiJS 的公共取图逻辑](../landscape.js)使用同一组尺寸与落脚点。点阵角色优先按整数倍显示，窄屏下会约束右侧对手的占用宽度。组队同伴与首领从图片宽度和列数计算取图位置。

## 制作与检验

1. 使用 image_gen 绘制透明人物和妖兽原稿。参考仙府旧图的站姿、衣色与持物重绘完整人物。对同一角色的动作按透明轮廓分格，统一脚底、缩放比例与取图顺序。将角色网格打包成无损 WebP。
2. [战斗素材](../art/dot)共 38 张，源文件合计 2,238,612 字节。仙府图集独立，源文件 303,766 字节。首战点阵只需对应性别的主角和青竹林第一组妖兽。仙府、同伴、组队首领与出战灵宠按场景请求。
3. [构建时](../scripts/sprites.mjs)对发布副本重新进行无损压缩。只有宽高与所有 RGBA 像素完全一致、体积更小时才替换。V20.38 发布时，39 张图集合计 2,169,194 字节。仙府图集 238,160 字节，青竹林首战的男修与妖兽合计 203,470 字节，女修与妖兽合计 206,832 字节。首战统计不含背景和脚本。
4. [自动检查](../tests/dot-art.test.cjs)覆盖 586 个战斗姿势和 23 个仙府形象，逐格检查边缘、主体面积、重复图案、编号和阶段。仙府同时检查眼部明暗和衣袍内部相邻像素的变化。动作测试覆盖不同起始偏移量、加速、收招、救援和击败后的消散。

## 原稿绘制记录

以下是入选原稿的绘制提示。游戏运行时读取上方列出的打包尺寸。

<details>
<summary>仙府全身</summary>

```text
Edit this complete garden sprite atlas of our original Chinese xianxia game. Redraw ALL 23 sprites in one coherent extremely polished pixel art resolution. IMPORTANT: unify the overly detailed face and the coarse body by drawing the ENTIRE body with finer pixel work, keeping the eyes and lips CLEAR. The whole sprite from face and hair ornaments to hands, sleeves, belts, props, boots and hems should be on the precise SAME level of pixel art detail. Crisp single pixel dark contour, clean tonal clusters, elegant mature five-head proportions, expressive open dark iris with light catchpoint, separate eyebrow, pleasant short little smile, true profile facing RIGHT. Refine robe embroidery, flowing hair and sleeve folds. No overly smooth pasted-on face. Keep the exact palette of each person, pose, identity, hair, clothing, held objects. First man looking at companion with a teacup, first woman holding a flower. Fox ears and tails for white haired girl row four, dragon horns in final row. Maintain EXACT order and layout: portrait 2:3 canvas, strict FOUR COLUMNS by SIX ROWS of equal square cells, last cell EMPTY. 4 + 4 + 4 + 4 + 4 + 3 = 23 complete isolated figures. All look to RIGHT. Level baseline, clear generous transparent gutters, fit each within 84% cell height. Full alpha transparency everywhere else, no shadow, no lines, NO writing, no grid markings, no background.
```

</details>

<details>
<summary>战斗男修</summary>

```text
For our original Chinese xianxia pixel art game. Redraw this EXACT full sprite sheet at twice the resolution with crisp new details, accurate elegant anatomy, especially visible dark eyes, brows, nose and short mouth with clear separation, neat hairpins, sleeves and boots. One unified 128-pixel grid for the entire figure. Vertical TALL 1:2 frame with exactly 4 COLUMNS by 8 ROWS of individual square cells. SAME male adult sword hero in all 32 poses, clean transparent margins around every sprite. Preserve order and colors precisely. Handsome man in indigo and deep jade/teal layered robe with silver details, dark boots and pants, black high ponytail with silver crown and turquoise ribbon streamers. Slender silver sword. Side profile facing to RIGHT throughout. No text, no FX, no shadows or lines. Clean full transparency. Well aligned, do not overlap legs or weapons across cells. EXACTLY EIGHT ROWS.
1 left to right: idle balanced with sword diagonally up to the right, relaxed breath with hems flowing gently, sword drawing back with bent knees, crouched wind-up with blade tucked back.
ROW 2: low lean forward ready to push, starting to run right, dash with torso inclined and hair streaming, lunging attack with sword pointing right at waist height and forward knee bent.
ROW 3: upward slashing strike leaning right, raised blade follow-through, low downstroke, rising from crouch to upright stance.
ROW 4: guard holding blade vertically in front, surprised flinch, hit recoil with upper body thrown BACK, battered kneeling recovery.
Row 5 four nearly identical subtle breathing frames standing ready with sword, vary ribbon and ponytail slightly. Row 6 four sequential spell motions, two fingers raised before chest, forming a seal, floating and lifting the sword overhead. Row 7 four continuing spell poses, descending, sweeping sword and extending open other hand forwards to cast. Row 8 hurt, one knee on ground, kneeling leaning on sword and kneeling with head bowed. All four final figures fully visible. EXACTLY FOUR COLUMNS AND EIGHT ROWS. Keep his cyan hair streamers long and clear, silver topknot and deep blue and emerald robes just like the male original. In row 5 keep the head and sword still between cells, animate the floating sashes.
```

</details>

<details>
<summary>战斗女修</summary>

```text
For our original Chinese xianxia pixel art game. Redraw this EXACT full sprite sheet at twice the resolution with crisp new details, accurate elegant anatomy, especially visible dark eyes, brows, nose and short mouth with clear separation, neat hairpins, sleeves and boots. One unified 128-pixel grid for the entire figure. Vertical TALL 1:2 frame with exactly 4 COLUMNS by 8 ROWS of individual square cells. SAME female adult sword hero in all 32 poses, clean transparent margins around every sprite. Preserve order and colors precisely. Woman with long dark purple hair, lilac white flower hairpin, streaming pink ribbons and billowing PALE BLUSH PINK and white layered hanfu with a mauve belt, slender silver sword. Side profile facing to RIGHT throughout. No text, no FX, no shadows or lines. Clean full transparency. Well aligned, do not overlap legs or weapons across cells. EXACTLY EIGHT ROWS.
1 left to right: idle balanced with sword diagonally up to the right, relaxed breath with hems flowing gently, sword drawing back with bent knees, crouched wind-up with blade tucked back.
ROW 2: low lean forward ready to push, starting to run right, dash with torso inclined and hair streaming, lunging attack with sword pointing right at waist height and forward knee bent.
ROW 3: upward slashing strike leaning right, raised blade follow-through, low downstroke, rising from crouch to upright stance.
ROW 4: guard holding blade vertically in front, surprised flinch, hit recoil with upper body thrown BACK, battered kneeling recovery.
Row 5 four nearly identical subtle breathing frames standing ready with sword, vary ribbon and ponytail slightly. Row 6 four sequential spell motions, two fingers raised before chest, forming a seal, floating and lifting the sword overhead. Row 7 four continuing spell poses, descending, sweeping sword and extending open other hand forwards to cast. Row 8 hurt, one knee on ground, kneeling leaning on sword and kneeling with head bowed. All four final figures fully visible. EXACTLY FOUR COLUMNS AND EIGHT ROWS.
```

</details>

<details>
<summary>同伴 1</summary>

```text
A precise TRANSPARENT sprite sheet for the production of an original Chinese xianxia pixel art role playing game. Use polished 32-bit Chinese pixel art rendered on a single 96px grid per figure. Make EXACTLY SIX COLUMNS of complete full-body pixel art characters separated by even empty gutters, facing to the RIGHT, with transparent background, no labels, shadows, writing, scenery, dust, slash arcs, light trails or lines anywhere. Clear, readable 1-pixel outlines and stylish highlights; elegant adult 5 head proportions, not babies. No cropped figure. Each centered sprite 75% of a square cell's height. Keep the head, boots, clothes, blades fully in each cell. Do not let them touch across the transparent cells. Crisp, beautiful game art. Distinctive period hair styles, elegant flowing robes and fully dressed. EACH ROW IS ONE DIFFERENT HERO, SIX ANIMATION POSES OF THE EXACT SAME CHARACTER WITH THE SAME WEAPON IN EVERY CELL OF THAT ROW.
Columns always in this order 1 ready stance 2 charging with weapon or hands raised 3 dashing leaning forward 4 attacking or casting towards the right extended hand in a lunge 5 recovery stance 6 recoil hit flinching backwards with the face turned up but still facing the right. Keep silhouettes readable. Always 6 full poses per row, modest sized swords or tools. SQUARE image, exact grid of 6 columns × 6 rows, 36 full figures.
Full rows from top to bottom:
1. A graceful adult female sword master with black flowing hair in a partial bun wearing flowing white and sky blue silk robes with blue ribbons. Silver slender sword.
2. A confident handsome adult male wanderer swordsman with windswept brown hair and a russet headband, pale blue-grey and navy Chinese robe, small brown gourd at waist, silver sword.
3. A gentle beautiful female healer with black hair bun, yellow floral hair pin, jade green flowing dress, cream underlayer, pink lotus in hand.
4. A young adult male herbal alchemist with messy tied black hair, dark forest green long robes and a small blue ceramic bottle in hand.
5. An athletic woman with a high brown ponytail, red martial arts costume with long red ribbons, dark pants and gold bracers, fighting with her fists.
6. A strong bearded muscular older Chinese warrior man with a topknot, heavy bronze and dark earth-brown armor, large round golden shield. All figures have precise little faces with a distinct visible dark eye and a short mouth. Keep all six poses for each person separated. No smoke, ground or shadows, transparent background.
```

</details>

<details>
<summary>同伴 2</summary>

```text
A precise TRANSPARENT sprite sheet for the production of an original Chinese xianxia pixel art role playing game. Use polished 32-bit Chinese pixel art rendered on a single 96px grid per figure. Make EXACTLY SIX COLUMNS of complete full-body pixel art characters separated by even empty gutters, facing to the RIGHT, with transparent background, no labels, shadows, writing, scenery, dust, slash arcs, light trails or lines anywhere. Clear, readable 1-pixel outlines and stylish highlights; elegant adult 5 head proportions, not babies. No cropped figure. Each centered sprite 75% of a square cell's height. Keep the head, boots, clothes, blades fully in each cell. Do not let them touch across the transparent cells. Crisp, beautiful game art. Distinctive period hair styles, elegant flowing robes and fully dressed. EACH ROW IS ONE DIFFERENT HERO, SIX ANIMATION POSES OF THE EXACT SAME CHARACTER WITH THE SAME WEAPON IN EVERY CELL OF THAT ROW.
Columns always in this order 1 ready stance 2 charging with weapon or hands raised 3 dashing leaning forward 4 attacking or casting towards the right extended hand in a lunge 5 recovery stance 6 recoil hit flinching backwards with the face turned up but still facing the right. Keep silhouettes readable. Always 6 full poses per row, modest sized swords or tools. SQUARE image, exact grid of 6 columns × 6 rows, 36 full figures.
Full rows from top to bottom:
1. An ice sorceress with long silver-white hair, blue gem tiara, pale icy periwinkle dress, small bell in hand.
2. A tall male scholar with dark long tied hair in luxurious deep ocean blue Chinese robes, with blue folding fan.
3. A fierce fire sorceress in vivid crimson red hanfu and a spectacular golden phoenix hair ornament, long flowing RED hair, casting with hand.
4. A cheerful brown-haired young male blacksmith with short ponytail, brown and black artisan clothing with orange sash, short forging hammer.
5. An elegant white-haired fox princess with fox ears and big fluffy white tail blushed pink at tip, pink white silk dress, casting with hands.
6. A mysterious violet midnight purple female assassin with long black purple hair and amethyst tiara, black and purple Chinese martial robes, silver dagger. All figures have precise little faces with a distinct visible dark eye and a short mouth. Keep all six poses for each person separated. No smoke, ground or shadows, transparent background.
```

</details>

<details>
<summary>同伴 3</summary>

```text
A precise TRANSPARENT sprite sheet for the production of an original Chinese xianxia pixel art role playing game. Use polished 32-bit Chinese pixel art rendered on a single 96px grid per figure. Make EXACTLY SIX COLUMNS of complete full-body pixel art characters separated by even empty gutters, facing to the RIGHT, with transparent background, no labels, shadows, writing, scenery, dust, slash arcs, light trails or lines anywhere. Clear, readable 1-pixel outlines and stylish highlights; elegant adult 5 head proportions, not babies. No cropped figure. Each centered sprite 75% of a square cell's height. Keep the head, boots, clothes, blades fully in each cell. Do not let them touch across the transparent cells. Crisp, beautiful game art. Distinctive period hair styles, elegant flowing robes and fully dressed. EACH ROW IS ONE DIFFERENT HERO, SIX ANIMATION POSES OF THE EXACT SAME CHARACTER WITH THE SAME WEAPON IN EVERY CELL OF THAT ROW.
Columns always in this order 1 ready stance 2 charging with weapon or hands raised 3 dashing leaning forward 4 attacking or casting towards the right extended hand in a lunge 5 recovery stance 6 recoil hit flinching backwards with the face turned up but still facing the right. Keep silhouettes readable. Always 6 full poses per row, modest sized swords or tools. SQUARE image, exact grid of 6 columns × 6 rows, 36 full figures.
Full rows from top to bottom:
1. A female merchant with floral updo, rich yellow gold and peach-orange hanfu, pink hand fan.
2. A gentle mystical fairy woman with long very pale lavender hair with lilac flowers, weightless lavender and white flowing silks, rolled scroll in hand.
3. A poised noble lady with black hair, plum flower pin, white and charcoal blue robe, straight silver sword.
4. A dark-haired handsome ominous man with a red forehead mark, flowing BLACK cape, red and black robe with silver details, a red blade.
5. A grinning male vagabond with high black ponytail, olive and bamboo green robes with brown accents, playing a green bamboo flute.
6. A tall astrologer man with dark violet hair and gold star diadem in flowing midnight navy robes with gold stars on the hem, a gold disk in hand. All figures have precise little faces with a distinct visible dark eye and a short mouth. Keep all six poses for each person separated. No smoke, ground or shadows, transparent background.
```

</details>

<details>
<summary>同伴 4</summary>

```text
A precise TRANSPARENT sprite sheet for the production of an original Chinese xianxia pixel art role playing game. Use polished 32-bit Chinese pixel art rendered on a single 96px grid per figure. Make EXACTLY SIX COLUMNS of complete full-body pixel art characters separated by even empty gutters, facing to the RIGHT, with transparent background, no labels, shadows, writing, scenery, dust, slash arcs, light trails or lines anywhere. Clear, readable 1-pixel outlines and stylish highlights; elegant adult 5 head proportions, not babies. No cropped figure. Each centered sprite 75% of a square cell's height. Keep the head, boots, clothes, blades fully in each cell. Do not let them touch across the transparent cells. Crisp, beautiful game art. Distinctive period hair styles, elegant flowing robes and fully dressed. EACH ROW IS ONE DIFFERENT HERO, SIX ANIMATION POSES OF THE EXACT SAME CHARACTER WITH THE SAME WEAPON IN EVERY CELL OF THAT ROW.
Columns always in this order 1 ready stance 2 charging with weapon or hands raised 3 dashing leaning forward 4 attacking or casting towards the right extended hand in a lunge 5 recovery stance 6 recoil hit flinching backwards with the face turned up but still facing the right. Keep silhouettes readable. Always 6 full poses per row, modest sized swords or tools. WIDE horizontal 2:1 canvas with a strict 6 column x 3 row grid. 18 complete figures.
Full rows from top to bottom:
1. A regal adult male dragon prince with flowing silver white hair and deer-like gold horns, dark jade and gold scaled armor, billowing emerald cloak, a blue dragon scale in hand.
2. A humble young adult male farmer hero with messy brown topknot, simple tan and dark brown Chinese traditional clothing and yellow ochre scarf, short wooden staff.
3. A gentle adult female guide, black hair in a high bun with green bamboo hairpin, mint-green and white Chinese dress with a gold bell in her right hand, green ribbon. All figures have precise little faces with a distinct visible dark eye and a short mouth. Keep all six poses for each person separated. No smoke, ground or shadows, transparent background.
```

</details>

<details>
<summary>秘境及组队对手 1</summary>

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a highly crafted and beautifully detailed 128 by 128 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
1. A plump grey-brown bamboo rat with round pink ears and thin tail; B fierce giant golden mantis with jade wing covers and big curved golden forearms.
2. A dark black bristly wild boar with ivory tusks; B coiled bright jade green cobra with pale belly, raised head.
3. A stout grey honey badger with bold black stripe mask and striped tail; B turquoise moth creature with large patterned open wings.
4. A russet brown raccoon cat with ringed tail; B dark navy armored horned rhinoceros beetle with a silver scythe horn.
5. A shaggy forest brown mandrill with bright emerald eyes and long arms; B slender blue-grey wolf.
6. A alpha wolf king, fierce larger grey and silver wolf with massive mane, shining gold markings and teal forehead gem; B small ivory white ice silk caterpillar, blue crystals on back.
All are new unique original designs with Chinese fantasy flair, clear dark keyline and vivid highlights. Mind the 6x6 grid, no touching at all, centered within each cell with generous transparent margins.
```

</details>

<details>
<summary>秘境及组队对手 2</summary>

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a highly crafted and beautifully detailed 128 by 128 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
1. A dark indigo vampire bat with ruby membrane wings; B ice cavern blue tarantula with pale crystalline legs.
2. A stocky white snow lynx black ear tufts and spotted coat; B slender long-bodied white arctic marten weasel with flowing tail.
3. A glowing deep blue ice moth with powder blue marks; B granite-scaled rock fish with spiky frost fins.
4. A silver and sky blue falcon with open wings; B midnight navy crystalline scorpion with a raised blue ice stinger.
5. A steel-armored spiky ice crab with large icy claws; B majestic gigantic coiled blue-white python king with snowflake crown and icy crests.
6. A slim charcoal lizard with orange fiery stripes; B a fiery black and ember-orange raven.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX.
All are new unique original designs with Chinese fantasy flair, clear dark keyline and vivid highlights. Mind the 6x6 grid, no touching at all, centered within each cell with generous transparent margins.
```

</details>

<details>
<summary>秘境及组队对手 3</summary>

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a highly crafted and beautifully detailed 128 by 128 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
1. A vermilion red scorpion with raised stinger; B dark wild jackal with flame tip on tail.
2. A large fire pheasant with orange plume and long golden tail; B black coal mountain mandrill with blazing red face.
3. A coiling dark giant centipede with red legs and horns; B massive humanoid lava stone golem with fiery cracks.
4. A charcoal tortoise with orange glowing magma shell; B huge red hellfire bull with gold horns.
5. A dark red armoured rhinoceros with blazing horn; B imposing fire bear king with red fiery mane and gold armor, roaring brown bear.
6. A sinister floating brass chinese lantern creature with a ghost face and blue flame inside; B big purple spider with a white skull pattern.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX.
All are new unique original designs with Chinese fantasy flair, clear dark keyline and vivid highlights. Mind the 6x6 grid, no touching at all, centered within each cell with generous transparent margins.
```

</details>

<details>
<summary>秘境及组队对手 4</summary>

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a highly crafted and beautifully detailed 128 by 128 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
1. A purple hooded ghost wraith with green-eyed dark face and ragged cloak; B black and violet raven.
2. A white-faced night owl, open dark wings; B emerald ghost demon bound in dark chains with skull face.
3. A dark violet-eyed giant muscular purple gorilla; B floating ivory skull engulfed in aqua ghost fire.
4. A human skeleton wearing ancient weathered chinese armor and helmet; B fierce stone tomb guardian lion beast with glowing green eyes.
5. A king of ghosts, big horned crimson armored Chinese general with flowing black cloak; B elegant white crane with copper wings and long beak.
6. A white jade ram with curled golden horns; B a scaled gold pangolin with arched golden back.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX.
All are new unique original designs with Chinese fantasy flair, clear dark keyline and vivid highlights. Mind the 6x6 grid, no touching at all, centered within each cell with generous transparent margins.
```

</details>

<details>
<summary>秘境及组队对手 5</summary>

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a highly crafted and beautifully detailed 128 by 128 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
1. A jade and gold little sparrow; B emerald peacock with open fan shaped jewelled tail.
2. A temple guardian stone ape; B tawny tufted lynx with bright gold eyes.
3. A graceful white stag with cloud mane and branching jade antlers; B regal golden guardian lion with a big curly mane.
4. A floating magical ornate bronze circular mirror creature with a ghost face; B dark blue lion with curly cloud markings and wild whiskers.
5. A heavy black and gold clockwork chinese armoured soldier; B imposing white tiger king with dark stripes, icy blue markings, flowing crest and big fangs.
6. A mighty golden roc eagle with open wings; B white celestial horse with silver mane and small wings.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX.
All are new unique original designs with Chinese fantasy flair, clear dark keyline and vivid highlights. Mind the 6x6 grid, no touching at all, centered within each cell with generous transparent margins.
```

</details>

<details>
<summary>秘境及组队对手 6</summary>

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a highly crafted and beautifully detailed 128 by 128 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
1. A grand white elephant with multiple ivory tusks, gold head collar; B elegant long-necked peach and pink heron.
2. A small long-tailed storm teal marten weasel with light green eyes; B fierce dark iron eagle with wings open.
3. A sleek blue green dragon-headed bird with long streamers; B giant chestnut Tibetan mastiff with big black mane.
4. A Chinese heavenly warrior with blue lion head and golden ornate armour; B emerald flying snake with large turquoise wings.
5. A majestic golden lightning QILIN, horse body, gold and blue dragon head, antlers, hooves, flowing gold mane; B plump purple and green swamp toad.
6. A dark iron-scaled long snout crocodile; B undead skeletal white stag with dark antlers and green eyes.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX.
All are new unique original designs with Chinese fantasy flair, clear dark keyline and vivid highlights. Mind the 6x6 grid, no touching at all, centered within each cell with generous transparent margins.
```

</details>

<details>
<summary>秘境及组队对手 7</summary>

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a highly crafted and beautifully detailed 128 by 128 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
1. A honey brown river otter with light cream muzzle and long dark tail; B a brown animated dead tree monster with bark face and branch arms.
2. A large snail with dark mossy spiral shell; B giant violet four-winged dragonfly with green eyes.
3. A jade water python with emerald scales curled upright; B coil-shaped dark violet Chinese dragon with ivory horns and whiskers.
4. A huge crowned tree king with green foliage on head, two log fists; B mighty black sacred Chinese tortoise with serpent tail and golden runes on shell.
5. A luminous pink and blue jellyfish; B armored navy shark with starry markings.
6. A red crab general with big armoured claws; B a blue manta ray with gold star pattern.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX.
All are new unique original designs with Chinese fantasy flair, clear dark keyline and vivid highlights. Mind the 6x6 grid, no touching at all, centered within each cell with generous transparent margins.
```

</details>

<details>
<summary>秘境及组队对手 8</summary>

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a highly crafted and beautifully detailed 128 by 128 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
1. A ferocious blue anglerfish with luminous antenna and white fangs; B a navy iron sea lobster with two large claws.
2. A lantern orange and gold floating cuttlefish with short tentacles; B green and blue sea siren, fully clothed in scaled armour, finned mermaid tail and teal hair.
3. A dark blue ocean wolf with shining silver mane; B a coiled coral-orange Chinese water dragon with coral antlers.
4. A colossal purple octopus king with crown; B majestic blue gigantic whale with broad golden-edged wing fins, gold starry markings, pale belly.
5. A bright orange fire fox with flame ears; B a light pink and gold peach blossom butterfly.
6. A white jade rabbit with tall ears and golden collar; B a brass and lavender incense burner monster with short feet and a purple smoke face.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX.
All are new unique original designs with Chinese fantasy flair, clear dark keyline and vivid highlights. Mind the 6x6 grid, no touching at all, centered within each cell with generous transparent margins.
```

</details>

<details>
<summary>秘境及组队对手 9</summary>

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a highly crafted and beautifully detailed 128 by 128 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
1. A red haired yaksha demon in dark Chinese battle armour; B golden and vermilion phoenix bird with short golden plumes.
2. A majestic scarlet fire phoenix, long flowing crimson gold flame feathers; B violet fox with three large purple tails.
3. A divine white nine-tailed fox queen with many elegant flowing white peach-tinted tails and red forehead gem; B purple leopard with blue lightning markings.
4. A pale blue thunder owl with raised frosty tufted wings; B three headed hell hound with black fur and orange eyes.
5. A golden sky serpent with gold feathered wings; B a massive dark violet thunder ox with a purple mane.
6. A gold and orange armored giant toad; B a fierce Buddhist wisdom king deity in blue and gold armour with fiery orange halo.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX.
All are new unique original designs with Chinese fantasy flair, clear dark keyline and vivid highlights. Mind the 6x6 grid, no touching at all, centered within each cell with generous transparent margins.
```

</details>

<details>
<summary>秘境及组队对手 10</summary>

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a highly crafted and beautifully detailed 128 by 128 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
1. A purple armoured lightning mantis with huge purple scythe arms; B dark grey massive humanoid storm golem with violet electric cracks.
2. A teal and jade Chinese long dragon with golden horns and coiled body; B formidable royal black-violet thunder dragon with electric blue glowing spines and antlers.
3. A massive world tree forest emperor with angry bark face and emerald leafy crown; B a dark navy serpentine horned sea dragon with aqua fins curled upward.
4. A glorious vermilion firebird with scarlet wings and golden flaming tail; B towering fully clothed demon king with gold curved horns, black and purple Chinese armour, red cape.
5. A sacred black tortoise with huge ornate turquoise shell, gold spikes and snake; B a vermilion coiled serpent with gold crown and flowing golden mane.
6. A majestic celestial Chinese white dragon with lavender lightning mane and antlers, huge curled body and frosty golden details; B imperial golden guardian lion with amber fur and curled golden mane.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX.
All are new unique original designs with Chinese fantasy flair, clear dark keyline and vivid highlights. Mind the 6x6 grid, no touching at all, centered within each cell with generous transparent margins.
```

</details>

<details>
<summary>涅槃及狂暴形态</summary>

```text
Create another square transparent pixel art bestiary sprite sheet for the same original Chinese fantasy game as reference. These are transformed special phase bosses. Use ONLY a 3 BY 3 GRID, 3 columns 3 rows, nine isolated and centered monsters in nine equal square cells, with generous transparent empty gutters, every character visible including tails and wing tips. Approximately 75% of each cell. Face LEFT. Transparent alpha outside each sprite, no text, no border, no grid, no floor, no glow outside edges. Fine highly polished 16-bit pixel-art, inky dark outlines, glowing highlights but hard edges. Consistent scale.
Every row shows a distinct form in three different poses from left to right: left cell idle strong crouch, center lunging to the left with mouth open and roaring, right cell rearing up head tilted back recoiling after being hit.
Row 1 repeat the red phoenix from the FIRST provided phoenix reference in a special reborn golden phoenix form. Blazing gold-white feathers, scarlet outlines and fiery wings, majestic tail.
Row 2 repeat the four legged Chinese dragon from the SECOND provided dragon reference but in an awakened lightning form. Ivory silver scales with rich blue cyan lightning mane, huge golden antler horns, gold ornaments. Fierce imperial lightning beast.
Row 3 the same dragon as the second row entering final rage form, with near-black obsidian scales, white face, vivid violet-lavender burning mane and red gold armored horns and gold claws. Same Chinese quadrupedal beast silhouette as the dragon from the SECOND provided reference.
No other monster. Use transparent empty background, clean gutters, strict 3x3 layout. Match the original silhouettes exactly, left-facing, finely detailed 192 pixel Chinese fantasy game sprites. Complete all nine fully separated sprites.
```

</details>
