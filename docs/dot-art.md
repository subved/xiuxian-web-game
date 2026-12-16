# 云岫问仙 · 山水点阵 V20.31

> 本文记录历史版本。[查看 V20.38 的仙府人物与战斗图集](pixel-v20-38.md)。

点阵只用于战斗角色。远山、楼阁、竹林和天气仍按原来的精度绘制，剑光、法阵与飘字独立叠加。下面三张图截自本版游戏的移动端模拟环境。

## 战斗实景

**青竹林**　男修携苍鬃狼王出战。灵宠站在主角侧前方，保留气血条和姓名的文字空间。

![青竹林首回合](dot-bamboo.webp)

**青丘天宫**　女修在演武观景中对阵九尾灵狐。切换「战斗形象」可以用同一招式重播。

![九尾灵狐](dot-fox.webp)

**五人试阵**　主角与四位同伴对阵混沌天龙。世界首领实战中，天龙的两次狂暴各有一套形态，焚天朱雀涅槃后也会换羽。

![五人试阵](dot-party.webp)

## 图集与动作

用内置图像生成工具 image_gen 绘制了 19 张透明动作原稿。把每组动作按轮廓分格，校准脚底与重心，保留发饰、披风、角和尾羽的边缘。各图集限制在 124 色以内，再以无损 WebP 封装。游戏只读取[打包完成的 38 张图集](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot)，合计 694,982 字节。文档截图不随游戏加载。

| 角色与文件 | 每格尺寸 | 图集读法 | 实际使用的姿势数 |
| --- | --- | --- | ---: |
| [男修](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/h0.webp)、[女修](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/h1.webp) | 80 × 80 | 每行四格。前十六格包括出剑、格挡、受击，后十六格包括呼吸、结印、施法、倒地和起身 | 64 |
| [秘境妖兽](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/m0.webp) m0 至 m9 与[秘境首领](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/l35.webp) l 加编号 | 普通 64 × 64、精英 80 × 80、首领 128 × 128 | 每种三格，按待机、出击、受击排列。普通与精英图集每行六格，步长 80。首领单独读取三格大图 | 336 |
| [仙缘同伴](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/c0.webp) c0 至 c6 | 80 × 80 | 每图三人，每人一行六格，按待机、蓄力、前冲、出击、收势、受击排列 | 126 |
| [组队首领](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/b6.webp) b0 至 b7 | 160 × 160 | 七位世界首领与镇岳金狮。每种形态一行三格，含朱雀涅槃和天龙两次狂暴 | 33 |
| [出战灵宠](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/pets.webp) | 48 × 48 | 每行九格，每只三格，按出战灵宠编号读取 | 27 |

共 586 个有效姿势。普通妖兽图集中留出的首领小图位置不重复计数。妖兽图集按出场次序打包，编号映射在 [landscape.js](../landscape.js) 的 `dotOrder` 和 `dotEnemy`。主角和灵宠由 [motion.js](../motion.js) 按本回合的动作进度选帧。首领换形读取战斗已结算的阶段，组队游历不会套用世界首领狂暴状态。

## 显示与加载

- 在「洞府设置 → 演武观景」可选对手、招式及 0.5、1、3 倍速。关闭动态效果时会显示静帧。这里的预演速度独立于真实战斗。
- 「精致点阵」同时支持 PixiJS 与 Canvas，两者共用脚底位置，角色使用最近邻采样。尽量按整数倍显示，窄屏优先保证画面完整。背景和特效保留原有采样。
- 「全身动作」和「圆形头像」仍可切回。头像设置只替换原本支持头像的战斗，组队沿用原有全身形象。偏好保存在当前浏览器，角色存档不变。
- 点阵模式按需加载当前主角、对手、队友和灵宠。按 `node scripts/size.mjs` 的竖屏男修资源清单，从选角到青竹林首战累计估计传输 1,093.5 KB。全身动作模式含下一组预取，估计为 1,786.7 KB。两者相差约 39%。这是文件传输量估算，实机加载耗时仍受缓存、网络与设备影响。

## 校验

执行 `node --test tests/dot-art.test.cjs` 检查每一格的透明边缘、主体面积、重复图像、编号和动作时间。执行 `npm run build` 后可用 `GAME_DIST=dist npm test` 验证发布文件，再用 `npm run test:trial` 检查 PixiJS 及 Canvas 对战。手动复核时可在「演武观景」切至太初雷狱，观察灭世雷龙受击时的角与尾，再到「画质与省电 → 五人试阵与报告」观察前后排遮挡。

## 绘制提示词

主角补充动作分别使用同一段提示词和各自的角色参考图。妖兽各组使用通用前缀接上对应的角色描述。图集中的取样尺寸与编号以游戏文件为准。

### 女修 · 挥剑与受击

```text
For the game developer's actual in-game animated sprite asset: a square sprite sheet of 16 separate, carefully aligned full body low-resolution pixel art sprites of ONE and the SAME elegant adult Chinese immortal swordswoman in profile, facing RIGHT, wearing the pink and white gown of the woman in the reference. Use only the woman from the reference, not the environment or mantis. Real true finely crafted SNES-era Chinese fantasy pixel art. Irregular stair-stepped hand-placed pixel clusters with 1-pixel dark ink outline, violet shadows, bright pale blush and moon white hanfu with billowing sleeves, deep mauve sash, long flowing dark purple ponytail with white flower hairpin, looped ribbons flying to left. A slender straight luminous silver sword with gold hilt held correctly in her right hand. Perfect 4.5-head anatomy. No magic light FX, no shadows, no arc streaks, no decoration, no text, no lines, no scenery. Fully transparent clear empty background, alpha.
MANDATORY square even 4 columns × 4 rows grid. Exactly one complete isolated character per equal square cell, same scale in every cell, transparent margin all sides of each sprite. No visible grid. Each sprite occupies about 75% cell height, centered with empty space for the sword. Keep the WHOLE sword, tip, head and feet inside EACH cell with clear gutters, no contact between neighboring cells. She always faces to the right. This is a frame by frame action animation, 16 different believable poses with body movement, do not just rotate the blade.
ROW 1 left to right: idle balanced with sword diagonally up to the right, relaxed breath with hems flowing gently, sword drawing back with bent knees, crouched wind-up with blade tucked back.
ROW 2: low lean forward ready to push, starting to run right, dash with torso inclined and hair streaming, lunging attack with sword pointing right at waist height and forward knee bent.
ROW 3: upward slashing strike leaning right, raised blade follow-through, low downstroke, rising from crouch to upright stance.
ROW 4: guard holding blade vertically in front, surprised flinch, hit recoil with upper body thrown BACK, battered kneeling recovery.
Only four rows. The silhouettes must have consistent visual mass and character design throughout. No dust, floor or other subject.
```

### 男修 · 挥剑与受击

```text
For the game developer's actual in-game animated sprite asset: a square sprite sheet of 16 separate, carefully aligned full body low-resolution pixel art sprites of ONE and the SAME elegant adult Chinese immortal swordsman in profile, facing RIGHT. Use the provided female sprite sheet ONLY as a template for exact layout and poses. Redesign every frame as a handsome young adult male Chinese wuxia hero with high masculine black topknot, distinctive silver headpiece, dark indigo and ink-teal hanfu. Real true finely crafted SNES-era Chinese fantasy pixel art. Irregular stair-stepped hand-placed pixel clusters with 1-pixel dark ink outline, indigo shadows, dark teal, malachite, blue and silver trim on layered flowing male martial robe, dark trousers and boots, silver waist belt, short high tied black ponytail with silver pin, long cyan tails of the headband flying left. A slender straight luminous silver sword with gold hilt held correctly in his right hand. Perfect 4.5-head anatomy. No magic light FX, no shadows, no arc streaks, no decoration, no text, no lines, no scenery. Fully transparent clear empty background, alpha.
MANDATORY square even 4 columns × 4 rows grid. Exactly one complete isolated character per equal square cell, same scale in every cell, transparent margin all sides of each sprite. No visible grid. Each sprite occupies about 75% cell height, centered with empty space for the sword. Keep the WHOLE sword, tip, head and feet inside EACH cell with clear gutters, no contact between neighboring cells. He always faces to the right. This is a frame by frame action animation, 16 different believable poses with body movement, do not just rotate the blade.
ROW 1 left to right: idle balanced with sword diagonally up to the right, relaxed breath with hems flowing gently, sword drawing back with bent knees, crouched wind-up with blade tucked back.
ROW 2: low lean forward ready to push, starting to run right, dash with torso inclined and hair streaming, lunging attack with sword pointing right at waist height and forward knee bent.
ROW 3: upward slashing strike leaning right, raised blade follow-through, low downstroke, rising from crouch to upright stance.
ROW 4: guard holding blade vertically in front, surprised flinch, hit recoil with upper body thrown BACK, battered kneeling recovery.
Only four rows. The silhouettes must have consistent visual mass and character design throughout. No dust, floor or other subject.
```

### 男修和女修 · 待机、结印、施术与倒地，分别以对应主角图集作参考

```text
Create a second ACTION SHEET for this same original game protagonist. Closely match reference proportions, outfit colors, hairstyle, pixel art, expression, and sword. TRANSPARENT SQUARE canvas. Strict equal 4 by 4 grid with exactly 16 separate living pixel sprites of the SAME character from the reference always FACING RIGHT. Full body inside every cell. Very clean traditional Chinese fantasy 16-bit pixel art sprite, rendered at about 75 pixels tall with ink pixel outline. Leave uninterrupted generous transparent gutters between characters, feet aligned, all strokes inside each cell including tip of sword. No floor, no lines, no background, absolutely no magic trails, lights, smoke, text or FX. New animations:
First row is FOUR near-identical subtle idle frames based only on the top-left reference pose, standing idle with the sword in front diagonally up, ponytail, hems and ribbons fluttering progressively, subtle breathing, vary slightly.
Second row is a magical attack. 4 distinct poses, from raising two fingers in front of chest holding sword up in other hand, forming a hand seal, to floating up and raising sword high overhead, ready to cast.
Third row 4 frames continuing powerful magic attack, levitating with billowing robes as sword is swept down from overhead, then throwing a palm out towards the right and ending with arm fully extended to the right, landing. Must be lively and dramatic, no actual magic effects, sprites only.
Fourth row is four stages of slow collapse and recovery, hurting stumble backward, falling to one knee supported by the sword, kneeling head down, then hunched down on both knees with head bowed, no injury or blood.
```

### 妖兽与首领 · 每组通用的前缀

```text
Create an actual 2D game production pixel sprite atlas PNG on fully TRANSPARENT background with absolutely no writing, no grid lines, no labels, no floor or shadow or extra elements. Original ancient Chinese xianxia bestiary. EXACT 6 equal width COLUMNS × 6 equal height ROWS on a square canvas, exactly 36 isolated full body sprites. Actual 16-bit pixel art on a coarse 64 by 64 grid per sprite, dark indigo one pixel silhouette outlines, beautiful hand pixelled highlights, color clusters, bold shapes and gleaming small eyes. Each in side profile facing LEFT including all attacks. All parts including limbs, tails, horns, weapons and wings completely inside their invisible square with at least 10% empty margin at ALL edges. No touching. Fit each into 76 percent of cell, centered with consistent scale in each trio. Uniform spacing essential.
Each row contains two different enemies. Columns 1 2 3 show three animation poses of monster A, columns 4 5 6 show three animation poses of monster B. The pattern in EVERY row: A standing idle, A lunging attacking toward the LEFT mouth open, A hurt flinching with head tilted up and leaning back still facing left; B idle, B attacking left, B hurt. Dynamic clearly different anatomy in poses. Keep distinctive details consistent in all 3 sprites of each monster. No detached projectiles, no magic effects, no glow outside the silhouette. The rows are as follows:
```

### 妖兽第 1 组

```text
1. A plump grey-brown bamboo rat with round pink ears and thin tail; B fierce giant golden mantis with jade wing covers and big curved golden forearms.
2. A dark black bristly wild boar with ivory tusks; B coiled bright jade green cobra with pale belly, raised head.
3. A stout grey honey badger with bold black stripe mask and striped tail; B turquoise moth creature with large patterned open wings.
4. A russet brown raccoon cat with ringed tail; B dark navy armored horned rhinoceros beetle with a silver scythe horn.
5. A shaggy forest brown mandrill with bright emerald eyes and long arms; B slender blue-grey wolf.
6. A alpha wolf king, fierce larger grey and silver wolf with massive mane, shining gold markings and teal forehead gem; B small ivory white ice silk caterpillar, blue crystals on back.
```

### 妖兽第 2 组

```text
1. A dark indigo vampire bat with ruby membrane wings; B ice cavern blue tarantula with pale crystalline legs.
2. A stocky white snow lynx black ear tufts and spotted coat; B slender long-bodied white arctic marten weasel with flowing tail.
3. A glowing deep blue ice moth with powder blue marks; B granite-scaled rock fish with spiky frost fins.
4. A silver and sky blue falcon with open wings; B midnight navy crystalline scorpion with a raised blue ice stinger.
5. A steel-armored spiky ice crab with large icy claws; B majestic gigantic coiled blue-white python king with snowflake crown and icy crests.
6. A slim charcoal lizard with orange fiery stripes; B a fiery black and ember-orange raven.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX. The provided image is a grid layout and rendering style reference ONLY. Replace every monster with the listed new monsters.
```

### 妖兽第 3 组

```text
1. A vermilion red scorpion with raised stinger; B dark wild jackal with flame tip on tail.
2. A large fire pheasant with orange plume and long golden tail; B black coal mountain mandrill with blazing red face.
3. A coiling dark giant centipede with red legs and horns; B massive humanoid lava stone golem with fiery cracks.
4. A charcoal tortoise with orange glowing magma shell; B huge red hellfire bull with gold horns.
5. A dark red armoured rhinoceros with blazing horn; B imposing fire bear king with red fiery mane and gold armor, roaring brown bear.
6. A sinister floating brass chinese lantern creature with a ghost face and blue flame inside; B big purple spider with a white skull pattern.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX. The provided image is a grid layout and rendering style reference ONLY. Replace every monster with the listed new monsters.
```

### 妖兽第 4 组

```text
1. A purple hooded ghost wraith with green-eyed dark face and ragged cloak; B black and violet raven.
2. A white-faced night owl, open dark wings; B emerald ghost demon bound in dark chains with skull face.
3. A dark violet-eyed giant muscular purple gorilla; B floating ivory skull engulfed in aqua ghost fire.
4. A human skeleton wearing ancient weathered chinese armor and helmet; B fierce stone tomb guardian lion beast with glowing green eyes.
5. A king of ghosts, big horned crimson armored Chinese general with flowing black cloak; B elegant white crane with copper wings and long beak.
6. A white jade ram with curled golden horns; B a scaled gold pangolin with arched golden back.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX. The provided image is a grid layout and rendering style reference ONLY. Replace every monster with the listed new monsters.
```

### 妖兽第 5 组

```text
1. A jade and gold little sparrow; B emerald peacock with open fan shaped jewelled tail.
2. A temple guardian stone ape; B tawny tufted lynx with bright gold eyes.
3. A graceful white stag with cloud mane and branching jade antlers; B regal golden guardian lion with a big curly mane.
4. A floating magical ornate bronze circular mirror creature with a ghost face; B dark blue lion with curly cloud markings and wild whiskers.
5. A heavy black and gold clockwork chinese armoured soldier; B imposing white tiger king with dark stripes, icy blue markings, flowing crest and big fangs.
6. A mighty golden roc eagle with open wings; B white celestial horse with silver mane and small wings.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX. The provided image is a grid layout and rendering style reference ONLY. Replace every monster with the listed new monsters.
```

### 妖兽第 6 组

```text
1. A grand white elephant with multiple ivory tusks, gold head collar; B elegant long-necked peach and pink heron.
2. A small long-tailed storm teal marten weasel with light green eyes; B fierce dark iron eagle with wings open.
3. A sleek blue green dragon-headed bird with long streamers; B giant chestnut Tibetan mastiff with big black mane.
4. A Chinese heavenly warrior with blue lion head and golden ornate armour; B emerald flying snake with large turquoise wings.
5. A majestic golden lightning QILIN, horse body, gold and blue dragon head, antlers, hooves, flowing gold mane; B plump purple and green swamp toad.
6. A dark iron-scaled long snout crocodile; B undead skeletal white stag with dark antlers and green eyes.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX. The provided image is a grid layout and rendering style reference ONLY. Replace every monster with the listed new monsters.
```

### 妖兽第 7 组

```text
1. A honey brown river otter with light cream muzzle and long dark tail; B a brown animated dead tree monster with bark face and branch arms.
2. A large snail with dark mossy spiral shell; B giant violet four-winged dragonfly with green eyes.
3. A jade water python with emerald scales curled upright; B coil-shaped dark violet Chinese dragon with ivory horns and whiskers.
4. A huge crowned tree king with green foliage on head, two log fists; B mighty black sacred Chinese tortoise with serpent tail and golden runes on shell.
5. A luminous pink and blue jellyfish; B armored navy shark with starry markings.
6. A red crab general with big armoured claws; B a blue manta ray with gold star pattern.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX. The provided image is a grid layout and rendering style reference ONLY. Replace every monster with the listed new monsters.
```

### 妖兽第 8 组

```text
1. A ferocious blue anglerfish with luminous antenna and white fangs; B a navy iron sea lobster with two large claws.
2. A lantern orange and gold floating cuttlefish with short tentacles; B green and blue sea siren, fully clothed in scaled armour, finned mermaid tail and teal hair.
3. A dark blue ocean wolf with shining silver mane; B a coiled coral-orange Chinese water dragon with coral antlers.
4. A colossal purple octopus king with crown; B majestic blue gigantic whale with broad golden-edged wing fins, gold starry markings, pale belly.
5. A bright orange fire fox with flame ears; B a light pink and gold peach blossom butterfly.
6. A white jade rabbit with tall ears and golden collar; B a brass and lavender incense burner monster with short feet and a purple smoke face.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX. The provided image is a grid layout and rendering style reference ONLY. Replace every monster with the listed new monsters.
```

### 妖兽第 9 组

```text
1. A red haired yaksha demon in dark Chinese battle armour; B golden and vermilion phoenix bird with short golden plumes.
2. A majestic scarlet fire phoenix, long flowing crimson gold flame feathers; B violet fox with three large purple tails.
3. A divine white nine-tailed fox queen with many elegant flowing white peach-tinted tails and red forehead gem; B purple leopard with blue lightning markings.
4. A pale blue thunder owl with raised frosty tufted wings; B three headed hell hound with black fur and orange eyes.
5. A golden sky serpent with gold feathered wings; B a massive dark violet thunder ox with a purple mane.
6. A gold and orange armored giant toad; B a fierce Buddhist wisdom king deity in blue and gold armour with fiery orange halo.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX. The provided image is a grid layout and rendering style reference ONLY. Replace every monster with the listed new monsters.
```

### 妖兽第 10 组（含组队首领）

```text
1. A purple armoured lightning mantis with huge purple scythe arms; B dark grey massive humanoid storm golem with violet electric cracks.
2. A teal and jade Chinese long dragon with golden horns and coiled body; B formidable royal black-violet thunder dragon with electric blue glowing spines and antlers.
3. A massive world tree forest emperor with angry bark face and emerald leafy crown; B a dark navy serpentine horned sea dragon with aqua fins curled upward.
4. A glorious vermilion firebird with scarlet wings and golden flaming tail; B towering fully clothed demon king with gold curved horns, black and purple Chinese armour, red cape.
5. A sacred black tortoise with huge ornate turquoise shell, gold spikes and snake; B a vermilion coiled serpent with gold crown and flowing golden mane.
6. A majestic celestial Chinese white dragon with lavender lightning mane and antlers, huge curled body and frosty golden details; B imperial golden guardian lion with amber fur and curled golden mane.
Every row has 6 complete sprites, split into two trios. Keep separate objects with CLEAR generous transparent empty gaps. No outside FX. The provided image is a grid layout and rendering style reference ONLY. Replace every monster with the listed new monsters.
```

### 仙缘 · 沈清霜至秦岳

```text
A precise TRANSPARENT sprite sheet for the production of an original Chinese xianxia pixel art role playing game. Use the reference solely as a 16-bit hand-pixeled rendering style, output layout is DIFFERENT. Make EXACTLY SIX COLUMNS of complete full-body pixel art characters separated by even empty gutters, facing to the RIGHT, with transparent background, no labels, shadows, writing, scenery, dust, slash arcs, light trails or lines anywhere. Clear, readable 1-pixel outlines and stylish highlights; same adult 4.5 head proportion as reference, not babies. No cropped figure. Each centered sprite 75% of a square cell's height. Keep the head, boots, clothes, blades fully in each cell. Do not let them touch across the transparent cells. Crisp, beautiful game art. Distinctive period hair styles, elegant flowing robes and fully dressed. EACH ROW IS ONE DIFFERENT HERO, SIX ANIMATION POSES OF THE EXACT SAME CHARACTER WITH THE SAME WEAPON IN EVERY CELL OF THAT ROW.
Columns always in this order 1 ready stance 2 charging with weapon or hands raised 3 dashing leaning forward 4 attacking or casting towards the right extended hand in a lunge 5 recovery stance 6 recoil hit flinching backwards with the face turned up but still facing the right. Keep silhouettes readable. Always 6 full poses per row, modest sized swords or tools. SQUARE image, exact grid of 6 columns × 6 rows, 36 full figures.
Full rows from top to bottom:
1. A graceful adult female sword master with black flowing hair in a partial bun wearing flowing white and sky blue silk robes with blue ribbons. Silver slender sword.
2. A confident handsome adult male wanderer swordsman with windswept brown hair and a russet headband, pale blue-grey and navy Chinese robe, small brown gourd at waist, silver sword.
3. A gentle beautiful female healer with black hair bun, yellow floral hair pin, jade green flowing dress, cream underlayer, pink lotus in hand.
4. A young adult male herbal alchemist with messy tied black hair, dark forest green long robes and a small blue ceramic bottle in hand.
5. An athletic woman with a high brown ponytail, red martial arts costume with long red ribbons, dark pants and gold bracers, fighting with her fists.
6. A strong bearded muscular older Chinese warrior man with a topknot, heavy bronze and dark earth-brown armor, large round golden shield.
```

### 仙缘 · 洛凝月至宁无心

```text
A precise TRANSPARENT sprite sheet for the production of an original Chinese xianxia pixel art role playing game. Use the reference solely as a 16-bit hand-pixeled rendering style, output layout is DIFFERENT. Make EXACTLY SIX COLUMNS of complete full-body pixel art characters separated by even empty gutters, facing to the RIGHT, with transparent background, no labels, shadows, writing, scenery, dust, slash arcs, light trails or lines anywhere. Clear, readable 1-pixel outlines and stylish highlights; same adult 4.5 head proportion as reference, not babies. No cropped figure. Each centered sprite 75% of a square cell's height. Keep the head, boots, clothes, blades fully in each cell. Do not let them touch across the transparent cells. Crisp, beautiful game art. Distinctive period hair styles, elegant flowing robes and fully dressed. EACH ROW IS ONE DIFFERENT HERO, SIX ANIMATION POSES OF THE EXACT SAME CHARACTER WITH THE SAME WEAPON IN EVERY CELL OF THAT ROW.
Columns always in this order 1 ready stance 2 charging with weapon or hands raised 3 dashing leaning forward 4 attacking or casting towards the right extended hand in a lunge 5 recovery stance 6 recoil hit flinching backwards with the face turned up but still facing the right. Keep silhouettes readable. Always 6 full poses per row, modest sized swords or tools. SQUARE image, exact grid of 6 columns × 6 rows, 36 full figures.
Full rows from top to bottom:
1. An ice sorceress with long silver-white hair, blue gem tiara, pale icy periwinkle dress, small bell in hand.
2. A tall male scholar with dark long tied hair in luxurious deep ocean blue Chinese robes, with blue folding fan.
3. A fierce fire sorceress in vivid crimson red hanfu and a spectacular golden phoenix hair ornament, long flowing RED hair, casting with hand.
4. A cheerful brown-haired young male blacksmith with short ponytail, brown and black artisan clothing with orange sash, short forging hammer.
5. An elegant white-haired fox princess with fox ears and big fluffy white tail blushed pink at tip, pink white silk dress, casting with hands.
6. A mysterious violet midnight purple female assassin with long black purple hair and amethyst tiara, black and purple Chinese martial robes, silver dagger.
```

### 仙缘 · 花知意至司命

```text
A precise TRANSPARENT sprite sheet for the production of an original Chinese xianxia pixel art role playing game. Use the reference solely as a 16-bit hand-pixeled rendering style, output layout is DIFFERENT. Make EXACTLY SIX COLUMNS of complete full-body pixel art characters separated by even empty gutters, facing to the RIGHT, with transparent background, no labels, shadows, writing, scenery, dust, slash arcs, light trails or lines anywhere. Clear, readable 1-pixel outlines and stylish highlights; same adult 4.5 head proportion as reference, not babies. No cropped figure. Each centered sprite 75% of a square cell's height. Keep the head, boots, clothes, blades fully in each cell. Do not let them touch across the transparent cells. Crisp, beautiful game art. Distinctive period hair styles, elegant flowing robes and fully dressed. EACH ROW IS ONE DIFFERENT HERO, SIX ANIMATION POSES OF THE EXACT SAME CHARACTER WITH THE SAME WEAPON IN EVERY CELL OF THAT ROW.
Columns always in this order 1 ready stance 2 charging with weapon or hands raised 3 dashing leaning forward 4 attacking or casting towards the right extended hand in a lunge 5 recovery stance 6 recoil hit flinching backwards with the face turned up but still facing the right. Keep silhouettes readable. Always 6 full poses per row, modest sized swords or tools. SQUARE image, exact grid of 6 columns × 6 rows, 36 full figures.
Full rows from top to bottom:
1. A female merchant with floral updo, rich yellow gold and peach-orange hanfu, pink hand fan.
2. A gentle mystical fairy woman with long very pale lavender hair with lilac flowers, weightless lavender and white flowing silks, rolled scroll in hand.
3. A poised noble lady with black hair, plum flower pin, white and charcoal blue robe, straight silver sword.
4. A dark-haired handsome ominous man with a red forehead mark, flowing BLACK cape, red and black robe with silver details, a red blade.
5. A grinning male vagabond with high black ponytail, olive and bamboo green robes with brown accents, playing a green bamboo flute.
6. A tall astrologer man with dark violet hair and gold star diadem in flowing midnight navy robes with gold stars on the hem, a gold disk in hand.
```

### 仙缘 · 敖玄、林凡、许青筠

```text
A precise TRANSPARENT sprite sheet for the production of an original Chinese xianxia pixel art role playing game. Use the reference solely as a 16-bit hand-pixeled rendering style, output layout is DIFFERENT. Make EXACTLY SIX COLUMNS of complete full-body pixel art characters separated by even empty gutters, facing to the RIGHT, with transparent background, no labels, shadows, writing, scenery, dust, slash arcs, light trails or lines anywhere. Clear, readable 1-pixel outlines and stylish highlights; same adult 4.5 head proportion as reference, not babies. No cropped figure. Each centered sprite 75% of a square cell's height. Keep the head, boots, clothes, blades fully in each cell. Do not let them touch across the transparent cells. Crisp, beautiful game art. Distinctive period hair styles, elegant flowing robes and fully dressed. EACH ROW IS ONE DIFFERENT HERO, SIX ANIMATION POSES OF THE EXACT SAME CHARACTER WITH THE SAME WEAPON IN EVERY CELL OF THAT ROW.
Columns always in this order 1 ready stance 2 charging with weapon or hands raised 3 dashing leaning forward 4 attacking or casting towards the right extended hand in a lunge 5 recovery stance 6 recoil hit flinching backwards with the face turned up but still facing the right. Keep silhouettes readable. Always 6 full poses per row, modest sized swords or tools. WIDE horizontal 2:1 canvas with a strict 6 column x 3 row grid. 18 complete figures.
Full rows from top to bottom:
1. A regal adult male dragon prince with flowing silver white hair and deer-like gold horns, dark jade and gold scaled armor, billowing emerald cloak, a blue dragon scale in hand.
2. A humble young adult male farmer hero with messy brown topknot, simple tan and dark brown Chinese traditional clothing and yellow ochre scarf, short wooden staff.
3. A gentle adult female guide, black hair in a high bun with green bamboo hairpin, mint-green and white Chinese dress with a gold bell in her right hand, green ribbon.
```

### 焚天朱雀与混沌天龙 · 阶段形态

```text
Create another square transparent pixel art bestiary sprite sheet for the same original Chinese fantasy game as reference. These are transformed special phase bosses. Use ONLY a 3 BY 3 GRID, 3 columns 3 rows, nine isolated and centered monsters in nine equal square cells, with generous transparent empty gutters, every character visible including tails and wing tips. Approximately 75% of each cell. Face LEFT. Transparent alpha outside each sprite, no text, no border, no grid, no floor, no glow outside edges. Fine highly polished 16-bit pixel-art, inky dark outlines, glowing highlights but hard edges. Consistent scale.
Every row shows a distinct form in three different poses from left to right: left cell idle strong crouch, center lunging to the left with mouth open and roaring, right cell rearing up head tilted back recoiling after being hit.
Row 1 repeat the red phoenix in row four on left of reference in a special reborn golden phoenix form. Blazing gold-white feathers, scarlet outlines and fiery wings, majestic tail.
Row 2 repeat the four legged Chinese dragon at bottom left of reference but in an awakened lightning form. Ivory silver scales with rich blue cyan lightning mane, huge golden antler horns, gold ornaments. Fierce imperial lightning beast.
Row 3 the same dragon as the second row entering final rage form, with near-black obsidian scales, white face, vivid violet-lavender burning mane and red gold armored horns and gold claws. Same Chinese quadrupedal beast silhouette as the dragon at bottom left in reference.
No other monster. Use transparent empty background, clean gutters, strict 3x3 layout.
```
