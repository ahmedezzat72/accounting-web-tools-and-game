# عدّاء المترو — Metro Dash Runner

لعبة جري لا نهائية أصلية ونظيفة في نفق مترو بثلاثة مسارات، بواجهة عربية RTL كاملة.
An original, clean Arabic RTL 3-lane metro tunnel endless runner.

## الأصالة والنظافة / Originality

- عمل أصلي بالكامل: الاسم والشخصية والرسوم والألوان من ابتكار هذا المشروع.
- لا علاقة له بأي لعبة تجارية معروفة في هذا النوع، ولا يستخدم اسمها أو شخصياتها أو أصولها أو علاماتها.
- كل الرسوم إجرائية (Procedural) مرسومة بالكود عبر PixiJS Graphics — لا صور خارجية إطلاقا.
- محتوى نظيف تماما: لا عنف ولا أذى مصوّر؛ الاصطدام بعائق يعني ببساطة انتهاء الرحلة،
  ولا أي محتوى غير لائق.

## طريقة اللعب / How to play

- **حاجز منخفض** (برتقالي مخطط): اقفز فوقه.
- **لافتة علوية** (خضراء بسهم لتحت): انزلق تحتها.
- **قطار واقف** يسد المسار: غيّر المسار، لا ينفع معه قفز ولا انزلاق.
- اجمع **التذاكر** (25 نقطة) و**العملات** (10 نقاط)، وتجاوز العوائق (+5 لكل عائق).
- السرعة تزيد تدريجيا مع المسافة حتى حد أقصى يبقي اللعب ممكنا.
- كل صف عوائق يترك مسارا آمنا واحدا على الأقل دائما (قاعدة عدالة في منطق التوليد).
- أفضل نتيجة محفوظة محليا في المتصفح (localStorage).

### التحكم / Controls

| الفعل | لوحة المفاتيح | اللمس |
|---|---|---|
| تغيير المسار | الأسهم يمين/يسار أو A/D | سحب يمين/يسار أو الأزرار |
| قفز | سهم لفوق أو W أو مسافة | سحب لفوق أو زر قفز |
| انزلاق | سهم لتحت أو S | سحب لتحت أو زر انزلاق |
| إيقاف مؤقت / استئناف | P أو Esc | زر إيقاف مؤقت |
| بدء / إعادة | Enter أو مسافة | زر ابدأ / العب من جديد |

ملاحظة: اتجاهات اليمين واليسار فيزيائية (زر اليسار يحرّك لليسار فعلا) رغم أن
الواجهة عربية RTL، حتى تطابق حركة الشاشة توقع اللاعب.

## المكتبات / Libraries — researched, installed, applied

- **Researched:** PixiJS (2D WebGL renderer) vs Phaser (full game engine) vs plain
  Canvas. Phaser is heavier than this single-screen runner needs; plain Canvas
  would mean hand-rolling the render loop and scaling. PixiJS fits genuinely:
  fast 2D rendering, a ticker loop, and a rich procedural `Graphics` API.
- **Installed:** `pixi.js` (runtime dependency) and `vite` (build tool), via npm —
  see `package.json` / `package-lock.json` for exact versions.
- **Applied:** PixiJS actually renders the whole game — tunnel arches, rails,
  sleepers, posters, barriers, signs, parked trains, pickups, the runner,
  particles and speed lines are all drawn each frame with `Graphics`, driven by
  `app.ticker`, with responsive resizing (`resizeTo`) and device-pixel-ratio
  handling. Vite builds with `base: './'` so `dist/` works from any sub-path.

## البنية / Structure

- `src/logic.js` — منطق لعب نقي بلا DOM ولا رسم: المسارات، القفز والانزلاق،
  توليد العوائق بعدالة (لا صف يسد المسارات الثلاثة)، التصادم، النقاط، منحنى السرعة،
  وRNG حتمي ببذرة. قابل للاختبار بالكامل.
- `src/main.js` — طبقة العرض PixiJS + ربط الإدخال (كيبورد/لمس/أزرار) + HUD عربي
  + حفظ الأفضل محليا + إيقاف تلقائي عند إخفاء التبويب.
- `tests/logic.test.js` — اختبارات `node --test` للمنطق النقي، ومنها محاكاة لاعب
  حذر ينجو في المرحلة الافتتاحية.
- `index.html` — صفحة عربية `lang="ar" dir="rtl"`.

## التشغيل / Run

```bash
npm install
npm test       # pure-logic tests
npm run dev    # local dev server
npm run build  # production build into dist/ (relative base './')
```
