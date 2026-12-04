# AGENTS.md — نسخة فارس من pixelfx

هذا المستودع نسخة من [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx) (رخصة MIT) مع إضافات فارس:
تصيير (render) متوازي على أجهزة GitHub Actions، وملاحظات استخدامها في لعبة الزومبي.

## اقرأ قبل أي شغل

1. `skills/pixelfx/SKILL.md`: الدليل الأصلي للمكتبة (استخدام التأثيرات، تلوينها، تصديرها، وصنع تأثيرات جديدة).
2. `docs/AUTHORING.md`: عقد كتابة تأثير جديد. لازم قبل أي تأثير جديد.
3. `docs/github-parallel-render.md`: طريقة الرندر على GitHub، وجدول التجارب، والدروس.
4. `docs/zombie-game.md`: وش ينفع لعبة الزومبي (Gravewave) من المكتبة وكيف ندمجه.

## ملاحظات المالك

- الرد بالعربي، بأسلوب طبيعي، وأي كلمة إنجليزية بين قوسين.
- الوصفة الشغالة ما تتعدل إلا بعد ما تقول لفارس ليش، وتجرب التعديل قبل ما تعتمده.
- أي تجربة رندر تنسجل سطر في جدول §4 في `docs/github-parallel-render.md`.
- إيميل الـ commit: `207413237+SA-502@users.noreply.github.com`.
- الرندر الصغير (تأثير أو فئة) أسرع في الجلسة نفسها (`node tools/render.mjs ...`). GitHub للمكتبة كاملة أو لما نبي GIF/MP4 لعدد كبير.
- لما يُسحب تحديث من المصدر الأصلي (patch-gg/pixelfx)، لا تمسح ملفات فارس: `AGENTS.md`، `docs/github-parallel-render.md`، `docs/zombie-game.md`، `tools/shard.mjs`، `.github/workflows/render-parallel.yml`.
