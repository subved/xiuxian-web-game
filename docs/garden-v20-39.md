# 仙府英姿 · V20.39

男主与十位男性仙缘沿用各自的身份和随身物件。发式、肩背、袍摆与站姿都参照角色立绘重新设计。可在「仙缘 → 仙府」切换道侣和庭院查看。

## 庭院预览

用游戏的角色图集和背景，按仙府双人布局绘制。每行从左向右排列。

![竹影小筑、听雪阁与海棠轩中的双人搭配](garden-v20-39.webp)

| 行 | 竹影小筑 | 听雪阁 | 海棠轩 |
| --- | --- | --- | --- |
| 一 | 男修与沈清霜 | 男修与许青筠 | 女修与顾长歌 |
| 二 | 女修与江蓠 | 女修与秦岳 | 女修与谢听澜 |
| 三 | 女修与陆离 | 女修与墨无涯 | 女修与萧无尘 |
| 四 | 女修与司命 | 女修与敖玄 | 女修与林凡 |

## 人物图集

![男女主角与 21 位仙缘](../art/bonds/garden.webp)

图集每格 192 × 192，整张 768 × 1152。两批男修原稿由内置绘图工具 image_gen 绘制，参照各自的仙府旧图和头像。分格后将脚底对齐，再与原有女修及女性仙缘共用调色板。12 位女性人物的像素与上一版完全相同，最末一格继续留空。预览图仅用于本文，游戏仍只请求一张仙府人物图集。

[点阵测试](../tests/dot-art.test.cjs)核对眼部、衣袍细节、脚底与双人相向站立时的间距。人物顺序、结缘规则和战斗图集均未改动。

## 绘制提示词

<details>
<summary>男主、顾长歌、江蓠、秦岳、谢听澜、陆离</summary>

```text
Edit the first image, a 3 column by 2 row transparent character sprite atlas from our original Chinese xianxia game. It shows the OLD versions of the characters, who are ALL MEN but look too similar to the women. REDRAW the whole figures with a new unmistakably handsome ADULT MALE design. The second picture shows their actual male portraits, each in exactly matching grid order, for facial traits, hair colors and personalities. Use the pixel art style of the first image.
Strict game art production layout: landscape 3:2 ratio, exactly 3 columns by 2 rows of equal SQUARE cells, ONE complete standing figure per requested cell, with separated feet on an even baseline. Every man faces RIGHT with a clean near profile view of his face and a slight three-quarter view of the chest to show both shoulders. Relaxed, upright, self assured men visiting a courtyard. All full bodies at equal height, about 85% of each cell, head to both boot soles, centered with generous transparent padding. No part overlaps a cell boundary. No crop. No backdrop, ground line or shadows. No labels, letters, grids, watermark or extra sprites.
Deluxe hand-pixelled classic Chinese fantasy RPG sprite art. Match the 192 pixel visual grid of the original, sharp, neat visible pixel clusters, dark 1-pixel outline, precise bright highlights, fine readable detail on hands, hair, belt, cloth and face, all one consistent pixel density. Small full body game figures roughly 5 heads tall. Make them look like DISTINCT elegant male wuxia heroes and masculine scholars, broad backs and squared shoulders noticeably wider than their hips, visibly strong necks, thicker straight sword brows, narrow focused eyes, straight clear nose bridge, firmer angular defined chins, lean athletic proportions. Keep them attractive, varied and expressive. Distinctively men's hairstyles, simple hair ties, topknots, masculine crowns and swept-back locks. No flower hairpins, no blush, eyeliner, painted lips, dolls, round baby faces, wasp waists or floor-length billowing skirts. Preserve the Chinese cross collars, embroidered robes and fine signature props. Split tunics, structured outer coats over dark trousers, men's belts and boots. Hair and ribbon tails drift slightly left. Distinct natural poses. Keep human hands anatomically clear with no extra arms.
Exactly SIX male characters, same order as the pictures.
TOP LEFT: the player, a composed young immortal swordsman, clean shaven, midnight black hair, high tied masculine topknot with silver geometric band, a few long loose strands and muted teal ribbons. Strong navy, muted teal, silver wave embroidery and pale inner tunic, thick belt, proud straight posture. Holding a small white porcelain tea cup at chest level with one hand, his other arm relaxed at side.
TOP CENTER: Gu Changge, spirited carefree swordsman 26, laughing, tousled chestnut hair held by a clearly visible RUST RED cloth HEADBAND across the forehead, short windswept high ponytail. Blue-grey layered traveling clothes, burnt orange belt sash, small warm brown wine gourd hanging from his waist, one hand at belt, relaxed stance.
TOP RIGHT: Jiang Li, clever male herbal alchemist 30, angular, swept-up black hair in a messy small bun, long sideburns, clean shaven, knowing smirk. Dark earthy olive-green robes with bronze gold trims, leather belt with medicine pouches and a single tiny white porcelain medicine bottle in his near hand.
BOTTOM LEFT: Qin Yue, robust reliable 37 year old dark-haired guardian, thick eyebrows, tanned square face, short neat black mustache and squared beard exactly like his portrait, tidy bun. Broadest and most imposing. Bronze-gold segmented shoulder guards on deep earth-brown martial robes, feet braced, arms confidently crossed.
BOTTOM CENTER: Xie Tinglan, calm refined noble male scholar 29, clean angular jawline, straight brows, sleek black hair in a high simple scholar's jade guan cap, long straight tied hair behind. Fine navy and silver-white ocean embroidered robe with broad shoulders, one hand holding a half open white folding fan low near his belt, other arm at his back.
BOTTOM RIGHT: Lu Li, cheerful male artisan 28, muscular and warm, tousled short auburn ponytail, lightly tanned, strong chin and broad grin. Cream rolled-up sleeves with strong forearms, short chestnut leather forging apron, copper buckles, brown wrist guards, dark pants, boots and a little tool pouch. Relaxed hands on belt.
```

</details>

<details>
<summary>墨无涯、萧无尘、司命、敖玄、林凡</summary>

```text
Edit the first image, a 3 column by 2 row transparent character sprite atlas from our original Chinese xianxia game. It shows the OLD versions of the characters, who are ALL MEN but look too similar to the women. REDRAW the whole figures with a new unmistakably handsome ADULT MALE design. The second picture shows their actual male portraits, each in exactly matching grid order, for facial traits, hair colors and personalities. Use the pixel art style of the first image.
Strict game art production layout: landscape 3:2 ratio, exactly 3 columns by 2 rows of equal SQUARE cells, ONE complete standing figure per requested cell, with separated feet on an even baseline. Every man faces RIGHT with a clean near profile view of his face and a slight three-quarter view of the chest to show both shoulders. Relaxed, upright, self assured men visiting a courtyard. All full bodies at equal height, about 85% of each cell, head to both boot soles, centered with generous transparent padding. No part overlaps a cell boundary. No crop. No backdrop, ground line or shadows. No labels, letters, grids, watermark or extra sprites.
Deluxe hand-pixelled classic Chinese fantasy RPG sprite art. Match the 192 pixel visual grid of the original, sharp, neat visible pixel clusters, dark 1-pixel outline, precise bright highlights, fine readable detail on hands, hair, belt, cloth and face, all one consistent pixel density. Small full body game figures roughly 5 heads tall. Make them look like DISTINCT elegant male wuxia heroes and masculine scholars, broad backs and squared shoulders noticeably wider than their hips, visibly strong necks, thicker straight sword brows, narrow focused eyes, straight clear nose bridge, firmer angular defined chins, lean athletic proportions. Keep them attractive, varied and expressive. Distinctively men's hairstyles, simple hair ties, topknots, masculine crowns and swept-back locks. No flower hairpins, no blush, eyeliner, painted lips, dolls, round baby faces, wasp waists or floor-length billowing skirts. Preserve the Chinese cross collars, embroidered robes and fine signature props. Split tunics, structured outer coats over dark trousers, men's belts and boots. Hair and ribbon tails drift slightly left. Distinct natural poses. Keep human hands anatomically clear with no extra arms.
The third image shows six unrelated finished male game sprites. Match ONLY their bold, confident, masculine rendering style, stature and face scale. DO NOT COPY those men or their clothes. The first two reference sheets define the characters below.
EXACTLY FIVE full male figures and one fully EMPTY transparent cell. TOP ROW has three men, BOTTOM ROW has TWO men at left and center, lower right is empty. All look toward the RIGHT.
TOP LEFT: Mo Wuya, commanding dark sect lord aged 36 with a stern angular clean shaven profile, strong brow, a tiny red flame mark on forehead, swept-back very dark hair with long straight locks tied by a pointed red and black band. Armored high shoulders, coal black high-collared cloak with crimson underlayer and gold edging, deep blood red sash, split hem, black boots, hand resting at belt. Calm proud upright, intense low gaze.
TOP CENTER: Xiao Wuchen, rugged roguish 39-year-old wandering bamboo musician, lightly tanned, short visible dark stubble at chin and jaw, easy laughing smile, dark messy windswept ponytail, weathered warm khaki traveling cloak and loose cream scarf over muted bamboo green tunic. Relaxed broad shoulders, one hand holds a slim green bamboo flute with holes diagonally across his lower chest. Worn brown boots.
TOP RIGHT: Siming, a refined and aloof male immortal astronomer with the appearance of an elegant 33-year-old man. Noble angular face, arched black brows, deep violet-black hair swept high in a neatly bound topknot with a single angular star emblem, NO flowers. Gold astronomical embroidery on a strong midnight blue long coat with white undershirt, high square shoulder panels, firm gold belt, dark boots. He holds a little delicate golden brass spherical armillary astrolabe on his outstretched palm at chest level BELOW his face. Calm, focused.
BOTTOM LEFT: Ao Xuan, powerfully masculine dragon prince with the appearance of a mature 30-year-old, thick neck, proud strong jawline, confident sharp golden eye and arched silver eyebrow, swept-back long flowing SILVER WHITE hair and two majestic tapered antler-like gold and ivory horns set on top of his head, very readable. Broad scaled armor, dark ocean teal with bright gold pauldrons and gold scale trim, dark boots, teal cloak drifting to left, one hand on belt, other arm loosely hanging. Show a complete clear silhouette of muscular dragon prince, no loose dangling ribbons.
BOTTOM CENTER: Lin Fan, a handsome young male farmer cultivator age 23. A wide friendly open smile, tanned farmworker with sturdy forearms, messy dark brown topknot tied with a plain straw cord, ochre scarf, simple warm brown short tunic over beige rolled-up sleeves, belt, cloth trousers and rugged boots. Holding a small bunch of golden ripe curved rice ears in one hand at his waist and a little straw pouch at his hip. No armor.
BOTTOM RIGHT: always leave this cell empty (fully transparent). No extra character, object or decoration. Preserve precise 3 by 2 layout.
```

</details>
