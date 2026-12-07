# Промты и нарезка иконок «Гравюры»

Исходник пака — не код и не вектор, а два сгенерированных листа и нарезчик.
SVG-иконок в проекте нет: всё, что стоит в интерфейсе, — `<img class="icon">` с PNG
из этой папки.

## Правила пака

- Словарь — 35 знаков; имя файла = название знака (`heart.png`, `i-sword` больше нет).
- Стиль — яркий мультяшный казуальный: тёмно-коричневый контур, cel-шейдинг, свет
  сверху-слева. Простые знаки (сердце, стрелки, шевроны, галочка, крутка) — строго
  анфас, симметрично, без боковых граней и наклона.
- Лист — квадратная сетка N×N на ровном хромакей-зелёном `#00FF00`; знак занимает
  около 72% ячейки. Генератор отдаёт квадрат, поэтому сетки только квадратные
  (6×6 или 3×3), а пустые ячейки — в конце.
- Итог — PNG 64×64 с прозрачным фоном; в интерфейсе мельче 15px не ставить.
- Референс стиля для новых партий — `generated-images/reference-pack-style.png`
  (шесть иконок пака). Сторонний `reference-icons-style.png` — только рабочий
  образец, в git не добавлять.

## 1. Мастер-промт: полный пак (сетка 6×6)

Референс — `reference-pack-style.png`. Порядок ячеек = порядок словаря.

```text
A complete game-UI icon pack delivered as ONE sprite sheet: a strict 6 × 6 grid (6 columns, 6 rows, 36 equal square cells), one icon per cell. Cells 1–35 (counting left to right, top to bottom) hold the icons listed below in that exact order; cell 36 stays empty. Square 1:1 image, maximum resolution. Draw everything in the style of the attached reference sheet — six icons from the same pack; match their outline weight, cel shading, palette and highlight placement.

STYLE — bright cartoon casual-game icons: smooth rounded, chunky, toy-like forms; a bold dark-brown outline (#2B1A10, never pure black) of even weight; clean cel shading — a solid base colour, one darker shade tone in the shadows, one or two crisp highlight shapes; vivid, saturated colour with no gradient washes, brush texture or grime; light from the upper left; objects with a consistent mild three-quarter perspective.

FLAT SYMBOLS — simple signs (heart, arrows, chevrons, check, loop) are flat symbols seen straight from the front: perfectly symmetrical about their own axis, no perspective, no isometric skew, no extruded side face. Volume comes from shading only.

PROJECT FLAVOUR — the game is set in fairy-tale old Rus. Give every icon restrained Slavic folk character: carved wooden details, brass fittings, small geometric ornaments (solar rosettes, rhombuses) on metal and wood. Build the colours around the game's palette — warm wood browns, bone #EAE0C6, brass and gold #C9A24B / #E0C078, blood red #D0563E, leaf green #8FAE62, ember orange #D99A3C, sparing blue #7CA3D8 and violet #B98AD8 — rendered as bright and clean as the reference. Ornaments are a seasoning, never louder than the silhouette.

TECHNICAL — this sheet is a production asset, not a poster. Every cell will be cropped and downscaled to a final 64 × 64 px PNG with a transparent background and shown as small as 15 px on a very dark brown UI (#161109). So: one single object per icon; a large, bold, instantly recognisable silhouette; thick shapes only — no thin lines or tiny details; no loose sparks, sparkles, dust or glow floating around an object; enough lit mid-tones that nothing turns into a black blob; each icon fills about 72 % of its cell, centred, with equal empty padding on all sides; the same visual weight across the whole pack. Background of every cell, including the empty one: one perfectly flat, uniform chroma-key green #00FF00 — no gradient, vignette, texture, grid lines or shadows on it. Never use that saturated green inside an icon. No text, letters, numbers, labels, captions, logos, cell borders or watermarks.

CONTENTS
Row 1 — player resources, the most polished icons in the pack:
1) HEART (health): a plump cartoon heart seen straight on — two equal lobes on the same level, the tip pointing straight down, the left half a mirror image of the right half. Blood red #D0563E, one small crisp light-pink highlight on the upper part of the left lobe, a darker red shade along the lower edge, bold dark-brown outline of even width. No side face, no blue-grey extruded depth, no tilt.
2) FLAME (fury): one tall cartoon flame with three tongues, ember orange with a pale-yellow core; a lone flame — no logs, no hearth.
3) GOLD: one thick gold coin with an embossed solar rosette.
4) SILVER: the same coin in polished silver with an embossed rhombus ornament.
5) GEM: a faceted crystal like the one in the reference, but deep crimson ruby, not pink.
Row 2 — combat and hunting:
6) SWORD: one straight Slavic sword, diagonal, blade up-right; polished steel, brass crossguard and pommel, leather-wrapped grip.
7) SHIELD: a heater shield like the reference's — steel rim, warm wooden face — with a blood-red stripe down the middle and a brass boss.
8) PAW (hunting): a pale bone-coloured beast paw print — one pad, three toes, claw marks.
9) MARCH (campaign): a mountain peak with a red pennant on top and a winding path leading up to it.
10) ARENA: two swords crossed in an X like the reference's, gold guards set with small red gems.
11) DEN (lair): a dark arched burrow in a grassy green mound, two glowing yellow eyes inside the opening.
Row 3 — loot and elements:
12) CROWN (boss): a heavy jagged iron-and-brass crown with dark-red gemstones.
13) QUILL: a white goose feather with a brass nib and a single ink drop.
14) SCROLL: a rolled parchment scroll with a red wax seal, like the reference's.
15) FIRE: a campfire — flame over two crossed logs (visually distinct from 2).
16) BOLT: one jagged lightning bolt, pale gold with a white-hot core.
17) THREAD: a wooden spool of red thread with a needle.
Row 4 — curses, nature, town:
18) EYE (evil eye): a wide-open amber eye with a slit pupil and short ray-like lashes.
19) MOON (dark mirage): a deep-blue crescent moon with two small stars and a wisp of cloud.
20) HERBS: a young sprout with two leaf-green leaves on a stem.
21) HOUSE (homestead): a log izba with carved window frames and a small horse-head roof ridge.
22) MARKET (shop): a market stall with a red-and-bone striped awning and a wooden counter.
23) ANVIL (forge): a blacksmith's anvil with a hammer on a wooden stump.
Row 5 — band and stats:
24) IDOL (shrine): a carved wooden idol — a round head with simple carved eyes and a big moustache, on a short post.
25) PEOPLE (warband): two busts side by side — a helmeted warrior in front, a smaller figure behind.
26) POTION: a round-bellied glass flask with a cork and glowing green liquid.
27) CLOCK (time): a round clock with a brass rim, a bone-coloured face and two clear hands.
28) SPEED: two bold chevrons pointing exactly right, one behind the other, flat and vertically symmetrical; brass with lighter tops; two short horizontal motion streaks on the left.
29) STAFF: a stout gnarled wooden staff, diagonal, with a big brass-capped knob.
Row 6 — gear and controls:
30) RING (charm): a brass ring set with a red gemstone, engraved with a tiny solar ornament.
31) COAT (cloak): a dark teal hooded cloak fastened with a brass clasp.
32) SPIN: one circular arrow seen straight on — a perfectly round flat ring, a true circle and not an ellipse, open at the top right where the arrowhead sits, brass, with a tapering tail.
33) UP: one bold arrow pointing exactly straight up — a thick vertical shaft and a symmetrical triangular head; the left half is a mirror image of the right half. Brass-and-gold fill #C9A24B with a lighter top #E0C078 and a slightly darker lower part, bold dark-brown outline. No isometric skew, no side face.
34) DOWN: the same arrow pointing exactly straight down — identical shape, size, outline weight and colours to 33, turned head over heels, again perfectly mirror-symmetric.
35) CHECK: one bold check mark, flat and front-facing — a short stroke rising from the left and a long stroke falling to the right; brass with a lighter top edge.

MUST STAY DISTINCT: 2 is a lone flame, 15 is a campfire with logs; 3 and 4 are the same coin in different metals; 6 is one sword, 10 is two crossed swords; 28 is a double chevron right, 33 and 34 are single arrows. Every other icon has its own unique silhouette.

Avoid: painterly or gritty dark-fantasy rendering, realistic textures, photorealism, 3D renders, thin line-art icons, pixel art, anime, any text.
```

## 2. Промт партии: ровные простые знаки (сетка 3×3)

Так была исправлена первая генерация: сердце и стрелки вышли с наклоном и боковой
гранью, как на стороннем референсе, а «скорость», «галочка» и «крутка» — с объёмом.
Блоки STYLE, FLAT SYMBOLS, PROJECT FLAVOUR, TECHNICAL и Avoid — те же, что в
мастер-промте; меняются шапка и CONTENTS.

```text
Six replacement icons for an existing game-UI icon pack, delivered as ONE sprite sheet: a strict 3 × 3 grid (3 columns, 3 rows, 9 equal square cells), one icon per cell. Cells 1–6 (counting left to right, top to bottom) hold the icons listed below in that exact order; cells 7, 8 and 9 stay empty. Square 1:1 image, maximum resolution.

CONTENTS
1) HEART: — как в мастер-промте, п. 1.
2) UP: — как в мастер-промте, п. 33.
3) DOWN: — как в мастер-промте, п. 34.
4) SPEED: — как в мастер-промте, п. 28.
5) CHECK: — как в мастер-промте, п. 35.
6) SPIN: — как в мастер-промте, п. 32.

MUST STAY DISTINCT: 2 and 3 are single full arrows with a shaft; 4 is a pair of chevrons without shafts; 6 is a closed loop.
```

## 3. Нарезка и подключение

Нужен Python с Pillow и numpy (один раз): `py -m venv .audit-tools/.venv`,
затем `.audit-tools/.venv/Scripts/python.exe -m pip install pillow numpy`.

Нарезчик сам находит сетку, убирает зелёный фон, выравнивает знаки по длинной
стороне и пишет PNG 64×64. Команды — из корня репозитория:

    PY=.audit-tools/.venv/Scripts/python.exe
    ICONS=prototypes/Г-Гравюра/icons

    # полный пак (лист 6×6)
    $PY -I -X utf8 $ICONS/slice.py generated-images/20261206-204348-A-complete-game-UI-icon-.jpg $ICONS

    # поверх него шесть простых знаков ровные (лист 3×3)
    $PY -I -X utf8 $ICONS/slice.py generated-images/20261206-205951-Six-replacement-icons-fo.jpg $ICONS --grid 3 --names heart,up,down,speed,check,spin

Порядок важен: вторая команда перекрывает сердце, стрелки, «скорость», «галочку»
и «крутку» из первого листа.

Новая иконка:

1. Сгенерировать партию по мастер-промту (или его блоку для простых знаков) с референсом `reference-pack-style.png`; лист — в `generated-images/`.
2. `$PY -I -X utf8 $ICONS/slice.py <лист> $ICONS --grid 3 --names <имена через запятую>` — имена ячеек по порядку; `--only` — что записать в пак.
3. В борде — `<img class="icon" src="icons/<имя>.png" alt="">`, в `_build/body.html` — `src="assets-icons/<имя>.png"` и ячейка в стори «Иконки».
4. `node design-system/_build/build.mjs` — сборка падает, если в body.html есть ссылка на отсутствующий файл.

Контроль листа до нарезки: `--preview <файл>` рисует контрольный лист — каждый знак крупно и в размерах 30/18/15 px на цветах интерфейса.
