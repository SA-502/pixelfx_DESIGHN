# pixelfx في لعبة الزومبي (Gravewave)

اللعبة: `SA-502/the-II-zombie-game`، رسمها Canvas 2D، منظور علوي حقيقي (من فوق مباشرة)، رسومات مرسومة بدقة عالية
(webp مثل `assets/zombies/brute.webp` بحجم 256)، والبلاط 48 بكسل. عندها نظام جسيمات خاص (`js/fx.js`: blood, sparks,
flame, explosion, muzzle, popup...) وطبقة إضاءة مظلمة.

## الفرق اللي لازم ننتبه له

- **المنظور:** أغلب تأثيرات pixelfx «جانبية»: الأرض على y = 0، والدخان والنار تطلع لفوق، والحلقات على الأرض بيضاوية.
  في لعبة من فوق، الانفجار المفروض يتوسع دائري من النقطة نفسها، فالجانبي يبان كأنه «ستيكر» واقف.
- **الأسلوب:** pixelfx بكسل آرت صريح، ورسومات اللعبة ناعمة. نكبّرها ×2 أو ×3 مع `imageSmoothingEnabled = false`،
  والأفضل اللي توهجه قوي (برق، نار، طاقة) لأنه يندمج مع أي أسلوب.

## اللي ينفع مباشرة (من غير تعديل تقريباً)

| التأثير | وين في اللعبة |
|---|---|
| `transitions/*` (iris, crt-off, glitch-wipe, burn-away, pixel-dissolve...) | بداية الجولة، الموت، تغيير الخريطة: الشاشة كاملة فما يفرق المنظور |
| `ui/*` (countdown, combo-counter, crit-number, damage-number, level-up, achievement) | الواجهة، عدّاد الجولات، الكومبو |
| `fire/flamethrower` (مع `angle`) | سلاح الـ dragon / قاذف اللهب |
| `lightning/zap-hit`، `lightning/chain-lightning` (الأقواس) | سلاح الـ arccaster |
| `projectiles/*` (bullet-tracer, energy-disc, cannon-shot...) مع `angle` | رصاص وقذائف |
| `impacts/hit-spark`، `impacts/hit-flash`، `impacts/crit-hit` | لحظة الإصابة (ومعها hit-stop من `act.hits`) |
| `pickups/loot-beam`، `pickups/collect-burst`، `pickups/chest-open` | الصناديق والقوى (power-ups) |
| `scifi/emp-blast`، `explosions/plasma-explosion` | أسلحة الطاقة (photon, quasar) |

## اللي يحتاج نسخة «من فوق» (نصنعها بطريقة المكتبة)

الانفجارات (grenade, barrel, small-explosion)، بقعة حمض الـ spitter (`nature/acid-splash`)، انفجار الـ bloater،
بقع الدم وموت الزومبي، ظهور الزومبي من الأرض، الثلج والمطر لخريطة frostfall. نصنعها كفئة جديدة
`src/fx/topdown/` بنفس الأدوات (Particles، p.disc، لوحات PAL) لكن: كل شي دائري من المركز، ما فيه جاذبية للأسفل،
والارتفاع يبان بالحجم والظل مو بالصعود على الشاشة.

## الحزمة «من فوق» (جاهزة)

| التأثير | وين في اللعبة | ملاحظات |
|---|---|---|
| `topdown/explosion` | القنابل، البراميل، انفجار الـ bloater والزعيم | `size` يكبّر/يصغّر، `palette` لون النار (مثلاً أخضر للـ bloater) |
| `topdown/acid-splash` | قذيفة الـ spitter لما تطيح | البقعة تبقى حوالي 2.5 ث وتذوب |
| `topdown/blood-splat` | إصابة الزومبي | موجّه لليمين: يدار بزاوية الرصاصة (`angle`)، `spread` عرض الرش |

كلها `bg: "floor"` (أرضية من فوق للمعاينة) وتشترك في `src/fx/topdown/_lib.js`.

## طريقة الدمج المقترحة

1. نرندر صفائح (`--sheet`) للتأثيرات المختارة: على GitHub أو في الجلسة.
2. ننسخ الـ PNG والـ JSON إلى `assets/fx/` في اللعبة.
3. مشغّل صغير في `js/fx.js` يقرأ الـ JSON (fps، pivot، الإطارات) ويرسم الإطار الحالي بـ `drawImage`
   مع `rotate` للتأثيرات الموجّهة. هذا أخف على الآيفون من تشغيل المكتبة حية.
4. التوهج: الصفيحة فيها التوهج كلون شفاف، ونضيف `FX.light` من اللعبة نفسها عشان يضيء الظلام.

## الدمج الحالي (2026-12-04)

في فرع `claude/pixelfx-topdown` في اللعبة (PR #3 إلى `claude/friendly-goodall-njen4s`):
- `js/fxsheets.js` مشغّل الصفائح. الصفائح في `assets/fx/*.webp` (WebP بدون فقد، أصغر من PNG بالربع).
- الانفجار: `explosion.webp` (نار)، `explosion-toxic.webp` (نفس التأثير بلوحة خضراء للـ bloater). الحجم = نصف قطر الانفجار ÷ 80.
- الحمض: `acid-splash.webp` بـ 20 إطار/ث. البقعة تعيش 4 ث في اللعبة والصفيحة 3.6 ث، فالمشغّل يتنقّل ذهاب وإياب بين 0.9 و2.2 ث وبعدين يشغّل آخر ثانية.
- الدم: `blood-splat.webp` بحجم 0.85 (1.35 كان كبير وصارت البقع تلتصق في بعض).
- لو عدّلت أي تأثير في `src/fx/topdown`، أعد رندره بنفس الأوامر وانسخه لـ `assets/fx` وحدّث الأرقام (fps، الإطارات، الأعمدة) في `SHEETS` داخل `js/fxsheets.js`.
