// Сборка стори-бука: ui-kit.html = каркас + tokens.css + base.css + components.css + kit.css + body.html
// Иконки и узор-причелина врастраются из РАБОЧЕГО борда «Гравюра» —
// стори-бук не расходится с ним по умолчанию.
// Запуск: node _build/build.mjs  (из design-system/)
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, p), "utf8");

const css = [read("../tokens.css"), read("../base.css"), read("../components.css"), read("kit.css")]
  .map((s) => s.trimEnd())
  .join("\n\n");

const body = read("body.html");

// SVG-словарь (линия + иконки-арты + узор o-sun) берём из рабочего борда: первый <defs>.
const boardPath = join(here, "..", "..", "prototypes", "Г-Гравюра", "СказочнаяРусь-Г-Гравюра.html");
const board = readFileSync(boardPath, "utf8");
const defs = board.match(/<defs>([\s\S]*?)<\/defs>/);
if (!defs) throw new Error("в рабочем борде не найден <defs> с иконками и узором");
const gvBlock = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${defs[1]}</defs></svg>`;

// растровые арты снаряжения: копия рядом с стори-буком (assets-gear/)
const gearSrc = join(here, "..", "..", "prototypes", "Г-Гравюра", "icons", "gear");
const gearDst = join(here, "..", "assets-gear");
let copied = 0;
try {
  mkdirSync(gearDst, { recursive: true });
  for (const f of readdirSync(gearSrc)) { copyFileSync(join(gearSrc, f), join(gearDst, f)); copied++; }
} catch (e) {
  console.error("не удалось скопировать арты снаряжения:", e.message);
}

// иконки-арты (объёмные): отдельные SVG рядом со стори-буком (assets-icons/).
// Список берём из блока ИКОНКИ-АРТЫ борда, чтобы файлы не разошлись со спрайтом.
const artBlockDefs = defs[1].match(/<!-- ИКОНКИ-АРТЫ:НАЧАЛО[\s\S]*?<!-- ИКОНКИ-АРТЫ:КОНЕЦ -->/);
const artIds = artBlockDefs ? [...artBlockDefs[0].matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]) : [];
const iconsSrc = join(here, "..", "..", "prototypes", "Г-Гравюра", "icons", "dist", "svg");
const iconsDst = join(here, "..", "assets-icons");
let iconsCopied = 0;
try {
  mkdirSync(iconsDst, { recursive: true });
  for (const id of artIds) {
    const name = id.replace(/^i-/, "") + ".svg";
    copyFileSync(join(iconsSrc, name), join(iconsDst, name));
    iconsCopied++;
  }
} catch (e) {
  console.error("не удалось скопировать иконки-арты:", e.message);
}

// портреты классов (квадратные арты 512×512): копия рядом со стори-буком (assets-portraits/)
const portraitsSrc = join(here, "..", "..", "art", "classes");
const portraitsDst = join(here, "..", "assets-portraits");
let portraitsCopied = 0;
try {
  mkdirSync(portraitsDst, { recursive: true });
  for (const f of readdirSync(portraitsSrc)) {
    if (!/_portrait_512x512\.png$/.test(f)) continue;
    copyFileSync(join(portraitsSrc, f), join(portraitsDst, f));
    portraitsCopied++;
  }
} catch (e) {
  console.error("не удалось скопировать портреты классов:", e.message);
}

// рабочий борд ссылается на те же портреты из своей подпапки (portraits/) — обновляем копии его ссылок
const boardPortraits = join(here, "..", "..", "prototypes", "Г-Гравюра", "portraits");
try {
  mkdirSync(boardPortraits, { recursive: true });
  for (const [, name] of board.matchAll(/src="portraits\/([^"]+)"/g)) copyFileSync(join(portraitsSrc, name), join(boardPortraits, name));
} catch (e) {
  console.error("не удалось скопировать портреты для борда:", e.message);
}

const title = "Сказочная Русь · «Гравюра» · стори-бук дизайн-системы";

let html = `<!doctype html>
<html lang="ru" data-zcode-design>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
${css}
</style>
</head>
${body}
`;
if (!html.includes("</body>")) throw new Error("в body.html нет закрывающего </body>");
html = html.replace("</body>", gvBlock + "\n</body>");
const out = join(here, "..", "ui-kit.html");
writeFileSync(out, html);
console.log("собрано:", out, `(${html.length} байт, артов снаряжения: ${copied}, иконок-артов: ${iconsCopied}, портретов: ${portraitsCopied})`);
