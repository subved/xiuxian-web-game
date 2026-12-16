# 仙缘画卷 · 二十位道友

> 本页记录 V19.1 的原始画卷。V20.8 暂停表情差分。顾长歌、司命、陆离的现行立绘与头像见 [V20.9 仙缘新绘](portraits-v20-9.md)。

游戏内打开「仙缘 → 仙缘录 → 赏立绘」，可翻阅全卷。点单人档案中的立绘可从当前心境开始预览。画卷不结识新道友，不改变当前拜访对象、好感或实际心境。

![二十位道友的澄明立绘，依名录编号从左至右、从上至下排列](portraits-v19-1.webp)

| 编号 | 道友 | 画面动作 | 透明图集 |
| --- | --- | --- | --- |
| 0 | 沈清霜 | 拢衣回眸，眼神清冷，蓝缎被风卷起 | [p0.webp](../art/bonds/p0.webp) |
| 1 | 顾长歌 | 举起酒葫芦仰头大笑，伸手邀人同饮 | [p1.webp](../art/bonds/p1.webp) |
| 2 | 苏晚棠 | 微微俯身，双手捧出绣兰香囊 | [p2.webp](../art/bonds/p2.webp) |
| 3 | 江蓠 | 捏着双口瓷瓶迎光细看，眉间微蹙 | [p3.webp](../art/bonds/p3.webp) |
| 4 | 叶红绫 | 咬着笑意拉紧护腕，红绫向身后扬起 | [p4.webp](../art/bonds/p4.webp) |
| 5 | 秦岳 | 胸前抱臂，铜牌垂落，肩膀如山 | [p5.webp](../art/bonds/p5.webp) |
| 6 | 洛凝月 | 合眼侧耳，听指间冰心铃的余音 | [p6.webp](../art/bonds/p6.webp) |
| 7 | 谢听澜 | 低头压平纸舟的一道折痕 | [p7.webp](../art/bonds/p7.webp) |
| 8 | 姬如焰 | 扬起下颌，指尖托着一簇火苗 | [p8.webp](../art/bonds/p8.webp) |
| 9 | 陆离 | 用护腕抹汗，一手搭着小锤 | [p9.webp](../art/bonds/p9.webp) |
| 10 | 白九璃 | 抱着白尾眨眼，笑着露出一颗小尖牙 | [p10.webp](../art/bonds/p10.webp) |
| 11 | 宁无心 | 放下半扇鬼面，警觉地回头张望 | [p11.webp](../art/bonds/p11.webp) |
| 12 | 花知意 | 怀抱算盘，指尖停在算珠上 | [p12.webp](../art/bonds/p12.webp) |
| 13 | 云梦瑶 | 长发浮起，抱紧无字玉简仰望远处 | [p13.webp](../art/bonds/p13.webp) |
| 14 | 慕容雪 | 垂眸看枝头红梅，腕下悬着玉印 | [p14.webp](../art/bonds/p14.webp) |
| 15 | 墨无涯 | 俯身落子，隔着棋局直视对手 | [p15.webp](../art/bonds/p15.webp) |
| 16 | 萧无尘 | 青竹笛搁在肩头，枕臂闭眼歇息 | [p16.webp](../art/bonds/p16.webp) |
| 17 | 司命 | 高举星盘，目光追着星轨 | [p17.webp](../art/bonds/p17.webp) |
| 18 | 敖玄 | 回身扬起披风，递出一片逆鳞 | [p18.webp](../art/bonds/p18.webp) |
| 19 | 林凡 | 扛着金黄的稻穗，挠头笑得腼腆 | [p19.webp](../art/bonds/p19.webp) |

## 游戏资源

内置图像生成工具以[上一版立绘](https://github.com/subved/xiuxian-web-game/tree/8ceb8a5b0ededa8131713e905a1cb7550aae0aca/art/bonds)左侧的单人形象为参照，保留发饰、服色与人物身份。每次绘制一位道友，使用透明背景。下方记录了通用提示词和按编号依次追加的个人提示词。

- 每张 WebP 为 960 × 960。左侧 640 × 960 是人物原画，右侧从上到下依次是欢欣、牵挂和振奋三块 320 × 320 的透明差分。
- 按人物头部倾角和双眼位置对齐眉眼，再独立对齐嘴部。三种心境只在主图内部叠放局部图层，保留发型、面部轮廓、动作和衣饰。叠放坐标在 `friends.js` 的 `faceOrigins` 中。
- [people.webp](../art/bonds/people.webp) 是 5 列、4 行的名录头像图集，每格 136 × 136。仙府、传书、仙盟等使用相同头像。传记场景与战斗动画单独保留。
- 构建后运行 `npm ci --prefix tests/gpu` 和 `node tests/gpu/expressions.cjs`，可按画卷的实际位置检查全部图层。眉眼与嘴部的坐标基准位于测试脚本中。

## 通用提示词

```text
Create a polished production-ready TRANSPARENT SQUARE 1:1 SPRITE ATLAS for an original Chinese fantasy RPG. Redraw the attached adult character in a brand new, highly specific dynamic pose and expression. Retain recognizable features, signature hair ornaments, colors and costume. Use the attached reference ONLY for identity and aesthetic, not the old pose. Premium semi-realistic painterly Chinese xianxia otome game illustration with refined fine line art, lively expressive eyes, soft bounced light, luminous skin, intricate fabric embroidery, artful hair highlights, restrained rich colors, realistic beautiful anatomy.
MANDATORY SQUARE LAYOUT: FOUR separate cutouts of this SAME adult character, with empty transparent gutters. LEFT TWO THIRDS of square contains ONE large expressive waist-up character, from top of hair fully in frame down to waist at lower edge, use maximum height, let face be large. Keep both arms and all hair within left 66% and stop at transparent gutter. RIGHT THIRD of square contains THREE equally sized isolated close-up HEAD ONLY expression sprites stacked VERTICALLY, centered in their 3 equal rows, chin to hairline, the same exact face and head orientation, angle, tilt and hairstyle as the new main pose. Vary ONLY the brows, eyes and lips. Top head joy with closed crescent eyes, middle head concerned with knitted brows, bottom head spirited with determined eyes and confident smile. All heads fully separate, no torso, props or hands on right. No panel borders, no text, no marks, no backdrop, no glow or particles outside character. Transparent negative space, native alpha.
LEFT MAIN CHARACTER direction:
```

## 个人提示词

### 0 · 沈清霜

沈清霜, 27-year-old woman, cool and vigilant senior disciple of a sword school. Her back and one intricately embroidered blue shoulder face us. She pauses while walking away, looks back to screen LEFT over her near shoulder, left-facing three-quarter angle, both eyes visible, gaze cuts sideways towards us, chin slightly lowered, lips firmly closed, subtly stern. Slim almond eyes, cool porcelain, sharp elegant profile. Tall black ponytail and silver hairpins with a delicate blue tassel, wind sweeps blue silk diagonally to the right. One hand lightly gathers her cloak on that near shoulder, showing a half-moon snow-jade clasp. White and ice-blue brocade, calm restraint. Keep the face clear of hair.

### 1 · 顾长歌

顾长歌, 26-year-old man, gregarious swashbuckling daredevil. Flowing red headband from the reference. Jubilant celebratory toast, torso in a dynamic diagonal, face turned three-quarter to screen RIGHT, head tipped back a little, strong jaw, crinkling eyes, wide open toothy laughing grin. Lift a distinctive small old brown double-gourd wine flask with red cord up high beside the right shoulder by its neck, elbow out. His broad cream and wine-red sleeves sweep, his messy brown hair streams to screen left. Make the joyous expression particularly infectious. In the smaller face sprites keep head angle, shift to closed-eye delighted grin, worried, resolute.

### 2 · 苏晚棠

苏晚棠, gentle adult 24-year-old village healer. Lean toward us slightly in a tender bow, face in soft three quarter view tilted to screen right, looking up into our eyes with shy caring warmth. Soft rounded cheeks, warm freckles, kind curved eyes. Both hands cradling and offering a delicate ivory drawstring sachet embroidered with one green orchid and yellow tassels toward the viewer, hands low under chin near her chest. Her dark braids and tiny daisies fall around her face and shoulders; soft celadon-green and cream hanfu embroidered with spring blossoms. Airy delicate silhouette.

### 3 · 江蓠

江蓠, 30-year-old male alchemist. Seen from a slight high angle, turned to screen left. He is absorbed in inspecting a tiny celadon twin-spouted vial held up at eye height to the LEFT of his face, delicately pinched between index finger and thumb, his other elbow rests on a folded arm. An analytical raised eyebrow, teasing asymmetrical smirk, narrow amber eyes trained on the bottle, angular cheeks. Distinct heavy long loose black braid over one shoulder, gold ginkgo on very dark pine green hanfu sleeves, jade clasp. Keep the vial separate from his face.

### 4 · 叶红绫

叶红绫, 24-year-old athletic woman on the verge of a sprint. Tanned, energetic, windblown. Her torso leans strongly forward and toward screen right, shoulders twisted, eyes looking straight at the viewer from a slight three quarter angle with a bold challenging toothy grin, one eyebrow higher than the other. She tugs the end of a bright red athletic binding around her opposite wrist, one clenched fist held up at shoulder height. An emphatic vivid red scarf whips back to screen left alongside a high streaming ponytail. Ochre sleeveless tunic with worn gold trim, slim powerful arms. Spark of a dare in her expression.

### 5 · 秦岳

秦岳, 37-year-old rugged broad-shouldered mountain gate guardian. Strong large square jaw and nose, mature laugh creases, tanned, unmistakable neat short full beard and moustache, thick straight eyebrows. Arms very firmly crossed, one hand resting on his opposite upper arm, body subtly turned to the left, low point of view to suggest physical scale; chin down as if sheltering someone shorter; stoic protective look, eyes soft. A bronze ID tablet on a cord, bronze lion clasp over heavy midnight cloak, strong silhouette of a solid wall.

### 6 · 洛凝月

洛凝月, 32-year-old woman of the moon palace. Amazing silvery white long hair, blue forehead gemstone, crescent diadem, silver-blue finery. A graceful almost three-quarter right-facing pose. Head tilted gently towards a tiny faceted silver bell hanging from her raised fingertips next to her ear. Eyes fully closed, long eyelashes, as if pausing to hear a distant echo, serene wistful expression, small relaxed lips. A loose sleeve curves to frame her face clear of it. Three smaller heads to right should instead have joyful open eyes, anxious open eyes, determined open eyes.

### 7 · 谢听澜

谢听澜, 29-year-old slender nobleman, intellectual water scholar. Leaning over a tiny elaborate folded white origami boat on a flat hand low at mid-chest, with the opposite finger pressing one folded edge. Chin lowered and head in 3/4 view towards screen left, tender smile, dreamy downcast eyes following the delicate paper boat as if thinking about distant friends. Long black hair, jade-green scholar crown, ear tassel, layered teal blue robes embroidered with lapping waves. Soft white inner sleeves draping around wrists.

### 8 · 姬如焰

姬如焰, proud adult 25-year-old fire clan princess. Hair vivid red with a spectacular gold phoenix hair ornament on top of her head and long scarlet tassels. Viewed from low angle, body turning and chin held high with haughty confidence, looks down at viewer from under her lashes, one corner of lips curled up in an imperious smirk. One hand on her hip, the other raised to side near shoulder with a single tiny golden flame perched on her raised index finger. Scarlet layered phoenix-feather sleeves fanning out, exposed rich gold embroidery, ruby forehead mark.

### 9 · 陆离

陆离, adult 28-year-old handsome hardworking artisan with sun-browned skin, smudge of charcoal on one cheek, russet messy bun. Captured on a break, one elbow up, the back of his rolled-up leather cuff brushes sweat from the side of his forehead, never obscures his eyes. He winks with a cheeky lopsided grin, three-quarter view to the left. Other hand rests low on the handle of a small ornate star-iron craftsman mallet tucked into his tool apron. Leather work apron with brass fittings over faded rust-red shirt, rolled sleeves. Muscular working forearms, warm natural skin.

### 10 · 白九璃

白九璃, immortal fox spirit, looks like an alluring 26-year-old adult woman. White fox ears and a large white fluffy tail curling up into her arms from below, bright pink streaks on cheeks, pink peach blossoms and pale blush silk hanfu. Playful prankster leaning to one side, head tilted sharply to screen left, a mischievous cheeky wink and a knowing wide smile, little fang peeking. She peeks around the upright tip of her own tail curling alongside her cheek without covering her face; a hand gently hugs the tail to her shoulder revealing peach-pit bracelet. White hair tumbling, fun asymmetric pose.

### 11 · 宁无心

宁无心, mysterious guarded woman aged 33. A sudden backward half turn to screen right, eyes glancing sharply towards the viewer from under narrowed lashes, lips parted in alert suspicion. Delicately lowering a beautiful ornate small black and violet theatrical half-mask AWAY from the face and holding it vertically beside her collarbone with two fingers; show the entire face uncovered. Dark purple-black hair sweeps toward screen left with flying violet silk veil, amethyst diadem, high collared dark purple and gold floral embroidery. Coiled alert body language.

### 12 · 花知意

花知意, accomplished 31-year-old elegant woman merchant. She leans in to bargain with the viewer, poised upright, face tilted slightly, single eyebrow lifted and sparkling worldly eyes, full knowing smile, rounded smiling cheeks and a tiny beauty mark. Bracing a small slim dark red wood abacus with gold beads and one chipped corner diagonally against her chest, her other hand poised mid-flick on the last bead. Lavish high coiffure of black hair with peonies, dangling gold ornaments and rose-red and gold layered robes. A generous yet calculating presence.

### 13 · 云梦瑶

云梦瑶, ancient dream immortal with the appearance of a refined adult woman aged 30. Lavender loose hair and translucent sleeve streamers sweep upward to the left as if underwater, giving a weightless silhouette. Her body leans back, head turned to screen right, eyes wide gazing up beyond us as if remembering a lost name, lips parted in wistful wonder. Crossed slim hands clasp a blank, pale, softly translucent lavender jade tablet against her heart. Very pale lilac gown, floral crystal diadem and hanging purple gem. No floating sparkles.

### 14 · 慕容雪

慕容雪, a restrained proud noble heiress of 24, adult woman. Graceful three-quarter view turning toward the left, spine erect in a tightly controlled formal bow. Pearl hair pin and jet-black hair in a neat bun with two long side locks. Her lips pressed together, lowered eyes watching a delicate branch with a few intense crimson plum blossoms that she holds out horizontally in one hand, the beautiful crooked twig rises next to her face without touching it. A square white jade seal with a red tassel hangs from her wrist. Crisp, very dark indigo and silver-white plum embroidered hanfu. Quiet stubbornness.

### 15 · 墨无涯

墨无涯, 36-year-old commanding man of the borderlands, dark long hair, vertical scarlet forehead sigil, black and crimson robes with angular silver pauldrons and black high collar. Dominant strategist. Leans forward over an unseen Go board, head slightly bowed, strong scowling brow, intimidating gaze directly up at the viewer, sharply cut cheekbones. Black gloved hand in the foreground dramatically poised to play a single polished BLACK round weiqi Go stone between his extended index and middle fingers. Other shoulder flung back, flowing cloak. Strong chiaroscuro, strong dynamic foreshortening.

### 16 · 萧无尘

萧无尘, rugged 39-year-old male wandering boatman. Utterly relaxed, seated slouch with head tipped back, peacefully CLOSED eyes, genuine satisfied smile, sun-weathered tan and short beard stubble, faint scar on cheek. One elbow arcs out to side with a hand tucked BEHIND his head. Other hand loosely holds a simple green bamboo flute diagonally across his shoulder. Worn moss-green patched travelling cape, rope and a little gourd, messy windblown dark bun. Expression of someone with no worries, listening to the wind. Right side smaller heads all have OPEN eyes.

### 17 · 司命

司命, immortal male astronomer who looks like an elegant ascetic adult man in his early thirties, dark blue hair, gold star diadem and long earrings. He turns toward screen LEFT and looks up raptly with widened bright golden eyes, brows slightly lifted, lips gently parted in discovery. Holding up a delicate brass astrolabe of tilted concentric rings with one chipped cog to one side just below eye line as if sighting a star. Keep device AWAY from face. A cascading sleeve of midnight blue silk with gilded constellation embroidery, thoughtful otherworldly silhouette.

### 18 · 敖玄

敖玄, proud adult imperial dragon prince appearing 29 years old, a strong man with two branching ivory dragon antlers, long silver hair, iridescent teal scales on cheekbones, turquoise earrings. Three quarter profile turned toward screen RIGHT. Tall chin lifted, appraising gaze cutting sideways back towards the viewer, a fierce, unamused mouth. He is swinging a heavy sea-green silk cloak around his back with one arm, and reaches forward with a SINGLE oversize gold-edged turquoise dragon scale grasped between fingers at chest level as if making a vow. Green-gold scaled shoulder guard. Wind and motion, flowing silver-white hair.

### 19 · 林凡

林凡, young adult male farmer aged 23, tanned skin and lightly freckled sunburned cheeks, soft square face, stray tufts of black hair tied with twine and a simple wooden pin, faded patched gray-blue hemp clothing with visible rough stitching. He stands slightly hunched with a big bundle of perfectly ripe golden grain slung diagonally over one shoulder. With his other hand sheepishly scratching the back of his head, he gives us an unguarded, bashful crooked toothy smile and looks to the side. A humble, determined and likable ordinary man. No luxury ornaments.
