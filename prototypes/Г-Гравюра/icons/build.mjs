// build.mjs — собирает dist/ из icons.mjs: отдельные SVG, спрайт, лист превью, манифест.
// Запуск: node build.mjs  (dist пересобирается с нуля)
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SIZE, parse, render, gradientDefs } from "./kit.mjs";
import { ICONS, sourceOf } from "./icons.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "dist");
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "svg"), { recursive: true });

// --- проверки исходников: уникальные id и читаемые пути ---
const seen = new Set();
for (const ic of ICONS) {
  if (seen.has(ic.id)) throw new Error("повтор id: " + ic.id);
  seen.add(ic.id);
  ic.layers.forEach((l) => parse(l.d));
}

const rendered = ICONS.map((ic) => {
  const body = render(ic.layers, ic.id);
  const standalone = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}"><defs>${gradientDefs(ic.layers)}</defs>${body}</svg>`;
  return { ...ic, file: "svg/" + ic.id.replace(/^i-/, "") + ".svg", standalone };
});

// отдельные файлы
for (const r of rendered) writeFileSync(join(dist, r.file), r.standalone + "\n");

// спрайт с общими градиентами — вставляется в <defs> страницы
const defs = [...new Set(rendered.flatMap((r) => gradientDefs(r.layers).match(/<(linear|radial)Gradient [\s\S]*?<\/\1Gradient>/g)))].join("");
const sprite = `<svg xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${rendered.map((r) => `<symbol id="${r.id}" viewBox="0 0 ${SIZE} ${SIZE}">${render(r.layers, r.id)}</symbol>`).join("")}</svg>`;
writeFileSync(join(dist, "sprite.svg"), sprite + "\n");

// лист превью
const use = (id, size) => `<svg width="${size}" height="${size}" aria-hidden="true"><use href="#${id}"/></svg>`;
const cells = (list, size) => list.map((r) => `<div class="cell">${use(r.id, size)}<small>${r.name}</small></div>`).join("");
const rows = rendered.map((r) => `<tr><th><code>${r.id}</code><small>${r.name}</small></th><td>${use(r.id, 30)}${use(r.id, 22)}${use(r.id, 18)}${use(r.id, 15)}</td><td class="on-bark">${use(r.id, 18)}</td><td class="on-inset">${use(r.id, 18)}</td><td>${r.use}</td></tr>`).join("");
const preview = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Иконки «Гравюра» — лист превью</title>
<style>
:root{--pit:#100d0a;--bark:#161109;--oak:#1e1811;--inset:#262015;--brass:#c9a24b;--brass-dim:rgba(201,162,75,.34);--brass-faint:rgba(201,162,75,.12);--bone:#eae0c6;--ash:#a8987a}
*{box-sizing:border-box}html,body{margin:0}
body{background:var(--pit);color:var(--bone);font:15px/1.5 "Palatino Linotype","Book Antiqua",Palatino,Georgia,serif;padding:40px 48px 72px}
h1{margin:0 0 6px;font-weight:600;font-size:30px;letter-spacing:.02em}
.sub{margin:0 0 28px;color:var(--ash);font-size:14px;max-width:70ch}
h2{margin:36px 0 10px;font-size:13px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--brass)}
.grid{display:grid;grid-template-columns:repeat(8,96px);border:1px solid var(--brass-dim);width:max-content;max-width:100%}
.cell{display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 6px 10px;background:var(--oak);border-right:1px solid var(--brass-faint);border-bottom:1px solid var(--brass-faint)}
.cell:nth-child(8n){border-right:0}
.cell small{font-size:12px;color:var(--ash);text-align:center;line-height:1.3}
.cell svg,.sizes svg{display:block}
table{border-collapse:collapse;font-size:14px}
th,td{text-align:left;vertical-align:middle;padding:8px 14px 8px 0;border-bottom:1px solid var(--brass-faint)}
th{font-weight:400;color:var(--ash)}th small{display:block;font-size:12px}
code{font:12px Consolas,"Lucida Console",Menlo,monospace;color:var(--brass)}
.sizes svg{display:inline-block;vertical-align:middle;margin-right:10px}
.on-bark{background:var(--bark)}.on-inset{background:var(--inset)}
</style></head><body>
<h1>Иконки «Гравюра»</h1>
<p class="sub">Сетка ${SIZE}×${SIZE}, свет сверху-слева. ${rendered.length} штуки. Исходники — <code>icons/icons.mjs</code>, сборка — <code>node icons/build.mjs</code>.</p>
<h2>Иконки · ${SIZE} px</h2>
<div class="grid" id="sheet32">${cells(rendered, 32)}</div>
<h2>×2 — для разбора деталей</h2>
<div class="grid" id="sheet64">${cells(rendered, 64)}</div>
<h2>В размерах прототипа · 30 / 22 / 18 / 15 px</h2>
<table id="sizes"><tr><th>Иконка</th><th>Размеры</th><th>18 на «коре»</th><th>18 в «углублении»</th><th>Где стоит</th></tr>${rows}</table>
<div id="zoom" style="position:absolute;left:-9999px;top:0;display:flex" aria-hidden="true">${rendered.map((r) => use(r.id, 32)).join("")}</div>
</body></html>
`;
writeFileSync(join(dist, "preview.html"), preview.replace("</head>", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defs}${rendered.map((r) => `<symbol id="${r.id}" viewBox="0 0 ${SIZE} ${SIZE}">${render(r.layers, r.id)}</symbol>`).join("")}</defs></svg>\n</head>`));

// манифест: что, где и откуда
const manifest = {
  direction: "Гравюра", grid: SIZE, light: "сверху-слева", light_deg: 315,
  sources: {
    contours: "все иконки нарисованы для проекта, внешних заимствований нет",
    volume: "градиенты, канты, контур — конвейер icons/kit.mjs",
    reference: "concept-art/icons_engraved_32_concept.png (эталон стиля, в сборку не входит)",
  },
  icons: rendered.map((r) => ({ id: r.id, file: r.file, name: r.name, use: r.use, source: sourceOf(r), bytes: Buffer.byteLength(r.standalone) })),
};
writeFileSync(join(dist, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

writeFileSync(join(here, "LICENSES.md"), `# Лицензии иконок «Гравюра»

Все иконки набора (\`${rendered.map((r) => r.id).join(", ")}\`) нарисованы для проекта
«Сказочная Русь» (icons/icons.mjs → kit.mjs). Внешних заимствований и генерации
изображений нет — лицензия у всего набора принадлежит проекту.
`);

console.log(`собрано ${rendered.length} иконки · спрайт ${(Buffer.byteLength(sprite) / 1024).toFixed(1)} КБ · ${rendered.map((r) => r.id).join(", ")}`);
