# 仙府眉目 · V20.33

> 本文记录历史版本。[查看 V20.38 的仙府人物与战斗图集](pixel-v20-38.md)。

结缘后从「仙缘 → 仙府」进入同心仙府。主角在左，道侣在右，两人的衣色和发饰沿用战斗点阵人物的设定。听雪阁里能看见洛凝月的冰心铃，竹影小筑里能看见许青筠的竹叶和双铃。三处庭院均可自由切换，人物不受景致限制。

![仙府中的男女主角和 21 位道侣](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/bonds/garden.webp)

[仙府图集](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/bonds/garden.webp)中每人占 360 × 360 像素，整张无损 WebP 为 1440 × 2160 像素，共 126,528 字节。打开双人庭院时才加载。切换道侣和庭院使用同一张图集，背景和原画立绘独立显示。

## 侧脸修整

旧图每人只有 120 × 120 像素。侧脸仅占其中很小一块，眉眼容易连在一起，嘴角也会在缩小时消失。用内置绘图工具 image_gen 以两组原稿的面部特写为参考，逐人修整了眉眼、鼻尖、嘴角和下颌。以眼睛为定位点把新侧脸对齐到发际和衣领。衣饰、持物、站姿仍按原有的点阵大小显示。

图集打包时已合并人物与脸部。浏览器直接缩放完整人物，避免在较小的屏幕上跳过瞳孔与嘴角的细线。没有启用动态表情或新增面部图层。[点阵测试](../tests/dot-art.test.cjs)逐一检查 23 个角色的眼部细节，覆盖透明缺口、明暗对比和低分辨率图片直接放大的情况。

| 行 | 第一列 | 第二列 | 第三列 | 第四列 |
| --- | --- | --- | --- | --- |
| 1 | 男修 | 女修 | 沈清霜 | 顾长歌 |
| 2 | 苏晚棠 | 江蓠 | 叶红绫 | 秦岳 |
| 3 | 洛凝月 | 谢听澜 | 姬如焰 | 陆离 |
| 4 | 白九璃 | 宁无心 | 花知意 | 云梦瑶 |
| 5 | 慕容雪 | 墨无涯 | 萧无尘 | 司命 |
| 6 | 敖玄 | 林凡 | 许青筠 | 留空 |

[仙府界面](../friends.js)依照主角性别和当前可见道侣编号选格。[样式表](../friends.css)只将右边的人物镜像，给两人保留相同的落脚高度。游戏里的「战斗形象」仍只控制战斗。没有可见道侣时，仙府沿用「仙府待归」页面。

## V20.32 人物原稿提示词

### 男修、女修和沈清霜至陆离

先以第二组庭院人物为排版参考，再参照[男修](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/h0.webp)、[女修](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/h1.webp)、[沈清霜等人](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/c0.webp)和[洛凝月等人](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/c2.webp)的战斗衣饰。

```text
For our original Chinese xianxia game, draw a transparent full-body pixel art sprite sheet of immortal adults relaxing in their private garden. Image 1 is our FINISHED GARDEN EXAMPLE. Match that exact grid layout, silhouette size, facial expressions, facing and style. Fill the last cell too, with all new people in this sheet. Images 2 to 5 are battle references only for wardrobe and color. Make NEW peaceful unarmed idle poses. Wide horizontal 4:3 canvas. Strict grid of 4 equal columns by 3 equal rows of SQUARE CELLS. One distinct person per cell. All are in SIDE VIEW FACING RIGHT looking at the eyes of an unseen companion to the right, quietly standing upright with a soft smile in conversation. Weight on both feet, natural relaxed hands near waist inside long sleeves, robes and ribbons drifting gently back to the left. No fighting, no swords, no weapons or armor props, no lunging. Beautiful refined Chinese 16-bit pixel art, deliberate crisp visible pixel clusters, delicate colored highlights and dark one pixel outlines, restrained rich colors, expressive faces at 80 pixel scale. Mature slim 4.5 to 5 heads tall, elegant adult proportions. Even height and baseline for all characters. Each COMPLETE figure is centered occupying 78 percent of its own cell height and at most 70 percent cell width. Generous transparent gutters between figures. No contact between neighbors, all ornaments and hems fully inside their own cells. Absolutely NO writing, grid lines, border, floor, shadows, particles, scenery or effects. Transparent empty alpha everywhere else. Exact order within each row from LEFT to RIGHT:
ROW ONE, four people: 1. Lead male with black high tied ponytail and silver crown, long ink-teal hanfu with silver trim and trailing cyan ribbon, gently offering a tiny white cup. 2. Lead female with flowing long dark purple-black ponytail, white flower hair ornament, long pink ribbons, moon white and pale pink layered gown with mauve belt, cradling a little peach blossom. 3. Black haired elegant woman in white and ice-blue robes, gold snowflake hairpin, long wide sleeves folded. 4. Male in grey-blue casual robes with high black messy ponytail, warm russet waist sash, carrying brown gourd at his hip.
ROW TWO, four people: 1. Gentle female healer with gold hairpin, pale jade and cream flowing robes, holding a tiny white lotus. 2. Male alchemist in dark olive and warm charcoal robes with a brown sash, holding a porcelain bottle. 3. Sporty young adult woman with high ponytail, short iris-red jacket, brown trousers tucked into red boots and red ribbons. 4. Tall strong middle-aged man with short beard and topknot, bulky bronze-gold pauldrons over layered ochre robes and dark trousers, empty relaxed hands.
ROW THREE, four people: 1. Serene ice princess, flowing silver white hair, light blue and pale periwinkle gown, blue crystals, tiny golden bell at her waist. 2. Scholarly male, long black ponytail, navy blue robes with silver trim holding half-open white folding fan. 3. Regal woman, flowing flame-red high ponytail with elaborate gold phoenix pins, vermilion and gold imperial hanfu. 4. Young adult male tinkerer with disheveled dark brown ponytail, orange and umber apron, rolled white sleeves, leather gloves and boots. Exactly 12 individual figures.
```

### 白九璃至许青筠

衣饰参照战斗图集 [c3](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/c3.webp)、[c4](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/c4.webp)、[c5](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/c5.webp) 和 [c6](https://github.com/subved/xiuxian-web-game/blob/f4ab3bb6993144e1f47e46ab684953ed07c2014a/art/dot/c6.webp)。

```text
For our original Chinese xianxia game, draw a transparent full-body pixel art sprite sheet of immortal adults relaxing in their private garden. Use the supplied battle sheets ONLY as references for wardrobe and precise pixel art rendering style. Make NEW peaceful unarmed idle poses. Different layout from references! Wide horizontal 4:3 canvas. Strict grid of 4 equal columns by 3 equal rows of SQUARE CELLS. One distinct person per cell. All are in SIDE VIEW FACING RIGHT looking at the eyes of an unseen companion to the right, quietly standing upright with a soft smile in conversation. Weight on both feet, natural relaxed hands near waist inside long sleeves, robes and ribbons drifting gently back to the left. No fighting, no swords, no weapons or armor props, no lunging. Beautiful refined Chinese 16-bit pixel art, deliberate crisp visible pixel clusters, delicate colored highlights and dark one pixel outlines, restrained rich colors, expressive faces at 80 pixel scale. Mature slim 4.5 to 5 heads tall, elegant adult proportions. Even height and baseline for all characters. Each COMPLETE figure is centered occupying 78 percent of its own cell height and at most 70 percent cell width. Generous transparent gutters between figures. No contact between neighbors, all ornaments and hems fully inside their own cells. Absolutely NO writing, grid lines, border, floor, shadows, particles, scenery or effects. Transparent empty alpha everywhere else. Exact order within each row from LEFT to RIGHT:
ROW ONE, four people: 1. White-haired fox princess in rose and ivory gown, fox ears and a cluster of fluffy cream tails curling tightly behind her. 2. Woman with purple-black hair, black and deep violet layered dress, holding a single little lantern. 3. Cheerful woman with elaborate upswept hair and golden flowers in peach-orange and gold gown, holding a pale round silk fan. 4. Ethereal long silver-lilac haired woman with long pastel lavender and white robes holding a pale jade tablet.
ROW TWO, four people: 1. Dark haired woman with little plum blossom ornament, silver-white and cool blue dress, holding a pink plum sprig. 2. Stern handsome male noble with black hair trailing down back, elegant black and dark crimson layered robes trimmed in gold, arms folded. 3. Male wanderer with high dark ponytail and beige scarf, billowing olive brown cloak, holding small green bamboo flute low against waist. 4. Elegant male astrologer with long dark hair and high gold crown, deep navy robes with golden stars, cradling a gold armillary sphere.
ROW THREE: 1. Male dragon prince with white flowing hair, gold antler horns, deep emerald and gold scale coat under green cape, hands together. 2. Modest young adult male farmer in earthy brown robes with mustard scarf, simple messy brown topknot and a small sheaf of golden rice. 3. Gentle adult female guide, dark hair bun with bamboo hairpin, pale mint-green and white gown, vibrant emerald ribbons and two small golden bells in her hands. 4. Leave this last cell transparent and empty. Exactly eleven original individual characters in the grid.
```

## V20.33 侧脸修整提示词

每组保持原来的四列排布，输入取自上面两组人物原稿中相同位置的面部特写。

### 男修、女修和沈清霜至陆离

```text
Edit the provided existing character sprite FACE atlas for an original Chinese xianxia pixel art RPG. This is a precision texture revision. Preserve the EXACT current tight crop of the profiles, location of each face, grid spacing, size of each cheek/eye/chin and the 4 columns x 3 rows of square cells. Side view facing RIGHT ONLY, one visible eye, exactly the same characters, hair silhouettes, ears, colors, costumes, posture, and accessories. The hair runs off the left and top and collars run off bottom just as in original, NO zooming out. Only fix the small faces. Clean highly legible and attractive mature anime pixel art profiles for an in-game tiny sprite, expert pixel clusters like a beautiful 32-bit fantasy JRPG. Each face will be viewed only 24 pixels high. Show ONE slightly larger expressive and unmistakable open eye per face, with a solid dark upper lash, a distinct dark iris looking to the RIGHT with one bright catchlight. Set the eyebrow apart from the eye leaving a small band of skin. Elegant short narrow eyebrow. Readable dark plum contour, warm lit skin with subtle blush, graceful small nose tip in profile and softly tapered chin. Clearly visible short distinct muted dark rose closed mouth with natural understated corner smile, relaxed emotion. Give the men handsome sharp eyes, confident brow, more defined jaw. No exaggerated grin. No noise. Keep the small in-game facial features clearly separated with high contrast on skin. Do not change character identity. Keep portraits precisely tile-aligned to original. Transparent background and clean edge alpha to the right of each face. No grid marks, lettering, borders or added objects. The twelve faces in order by row are male, female, female, male / female, male, female, mature bearded male / ice-blue eyed silver-haired woman, man, red-haired woman, man. Keep the original beard and moustache for the bearded man.
```

### 白九璃至许青筠

```text
Edit the provided existing character sprite FACE atlas for an original Chinese xianxia pixel art RPG. This is a precision texture revision. Preserve the EXACT current tight crop of the profiles, location of each face, grid spacing, size of each cheek/eye/chin and the 4 columns x 3 rows of square cells. Side view facing RIGHT ONLY, one visible eye, exactly the same characters, hair silhouettes, ears, colors, costumes, posture, and accessories. The hair runs off the left and top and collars run off bottom just as in original, NO zooming out. Only fix the small faces. Clean highly legible and attractive mature anime pixel art profiles for an in-game tiny sprite, expert pixel clusters like a beautiful 32-bit fantasy JRPG. Each face will be viewed only 24 pixels high. Show ONE slightly larger expressive and unmistakable open eye per face, with a solid dark upper lash, a distinct dark iris looking to the RIGHT with one bright catchlight. Set the eyebrow apart from the eye leaving a small band of skin. Elegant short narrow eyebrow. Readable dark plum contour, warm lit skin with subtle blush, graceful small nose tip in profile and softly tapered chin. Clearly visible short distinct muted dark rose closed mouth with natural understated corner smile, relaxed emotion. Give the men handsome sharp eyes, confident brow, more defined jaw. No exaggerated grin. No noise. Keep the small in-game facial features clearly separated with high contrast on skin. Do not change character identity. Keep portraits precisely tile-aligned to original. Transparent background and clean edge alpha to the right of each face. No grid marks, lettering, borders or added objects. All eleven faces in order by row are four women / woman and three men / silver-haired man, brown haired man, dark haired woman and the bottom right cell stays transparent empty. Keep the pointed ears in the two silver-haired characters. Use the same gentle closed-lip smile for the third woman in the top row too.
```
