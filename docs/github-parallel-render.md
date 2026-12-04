# رندر pixelfx على أجهزة GitHub بالتوازي

## 1. الفكرة

ملف `.github/workflows/render-parallel.yml` يوزّع التأثيرات على عدة أجهزة (19 بالحساب المجاني + جهاز للتجميع = 20).
`tools/shard.mjs` يقسم الشغل بالتساوي حسب «المدة × عدد الإطارات × مساحة الإطار»، والأثقل يروح أول لأخف جهاز،
فما يتأخر جهاز عن الباقي. آخر خطوة تجمع كل شي في تنزيل واحد اسمه `pixelfx-renders`.

## 2. المدخلات

| المدخل | الافتراضي | المعنى |
|---|---|---|
| `target` | `*` | كل المكتبة، أو فئة (`fire`)، أو تأثيرات (`fire/torch,ice/*`) |
| `formats` | `sheet gif` | `sheet` صفيحة PNG شفافة + JSON للمحركات، `gif` و`mp4` معاينات، `all` كل الإطارات في الـ contact sheet |
| `machines` | `19` | عدد الأجهزة (39 لو صار الحساب Pro / باقة الطالب) |
| `opts` | فاضي | JSON يمرر لكل تأثير، مثل لوحة ألوان (`palette`) |
| `extra` | فاضي | أعلام إضافية لـ `render.mjs` مثل `--scale 4 --bg none --seed 7` |

## 3. التشغيل

من الواجهة: Actions ← render-parallel ← Run workflow.

من جلسة Claude (بعد `add_repo` بصلاحية `push`):

```bash
gh api repos/SA-502/pixelfx_DESIGHN/actions/workflows/render-parallel.yml/dispatches \
  -f ref=main -f 'inputs[target]=*' -f 'inputs[formats]=sheet gif' -f 'inputs[machines]=19'
```

بعدها تابع التشغيلة (`gh api repos/SA-502/pixelfx_DESIGHN/actions/runs?per_page=1`)، وسطور
`piece J: N effects: Ss` في ملخص خطوة التجميع تعطيك وقت كل جهاز. النتيجة في Artifact اسمه `pixelfx-renders`
(يبقى 30 يوم).

## 4. جدول التجارب

| التاريخ | الهدف | الصيغ | الأجهزة | الوقت الكلي | أسرع / أبطأ جهاز | ملاحظات |
|---|---|---|---|---|---|---|
| 2026-12-04 | `*` (244) | `sheet` | 1 (جلسة Claude) | 4:46 | — | مرجع: بدون توازي وبدون GIF |
| 2026-12-04 | `explosions` (17) | `sheet gif` | 1 (جلسة Claude) | 0:43 | — | الـ GIF أغلب الوقت |
| 2026-12-04 | `*` (244) | `sheet gif` | 19 + 1 تجميع | 1:44 | 15 ث / 35 ث (رندر فقط) | أول تشغيلة. نجحت كلها. الناتج 573 ميقا |

## 5. الدروس

- الرندر نفسه Node بدون أي تثبيت (`npm install` مو لازم). ffmpeg ينزل بس لما نطلب GIF/MP4.
- المكتبة كاملة مع GIF طلعت 573 ميقا (توقعنا 200 إلى 250 وطلع غلط)، فالنتيجة Artifact مو commit في المستودع.
- أغلب وقت التشغيلة تجهيز الأجهزة والتجميع (قرابة دقيقة)، والرندر نفسه 15 إلى 35 ثانية لكل جهاز. يعني زيادة الأجهزة فوق 19 ما بتفرق كثير للمكتبة الحالية.
