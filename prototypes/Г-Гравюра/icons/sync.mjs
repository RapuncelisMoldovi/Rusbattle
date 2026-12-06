// sync.mjs — переносит объёмные иконки из icons.mjs в спрайт рабочего борда
// (и его исходник .audit-tools/g-parts/02-defs.html), в блок между маркерами ИКОНКИ-АРТЫ.
// Запуск: node sync.mjs  — после правок icons.mjs. Стори-бук забирает спрайт борда при сборке.
// SPRITE — знаки, стоящие в интерфейсе; остальные (мечи, лапа) лежат только в dist/.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SIZE, render, gradientDefs } from "./kit.mjs";
import { ICONS } from "./icons.mjs";

export const SPRITE = ["i-heart", "i-gold", "i-silver", "i-gem"];
const BEGIN = "<!-- ИКОНКИ-АРТЫ:НАЧАЛО — объёмные знаки со своей палитрой; исходник icons/icons.mjs, перенос — node icons/sync.mjs -->";
const END = "<!-- ИКОНКИ-АРТЫ:КОНЕЦ -->";

/** блок для <defs>: нужные градиенты + символы 32-сетки (переносы строк \n) */
export function artBlock() {
  const list = SPRITE.map((id) => {
    const ic = ICONS.find((x) => x.id === id);
    if (!ic) throw new Error("в icons.mjs нет иконки " + id);
    return ic;
  });
  const defs = [...new Set(list.flatMap((ic) => gradientDefs(ic.layers).match(/<(linear|radial)Gradient [\s\S]*?<\/\1Gradient>/g)))].join("");
  const body = list.map((ic) => `<symbol id="${ic.id}" viewBox="0 0 ${SIZE} ${SIZE}">${render(ic.layers, ic.id)}</symbol>`).join("");
  return `    ${BEGIN}\n    ${defs}${body}\n    ${END}`;
}

const here = dirname(fileURLToPath(import.meta.url));
const isMain = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const targets = [
    join(here, "..", "СказочнаяРусь-Г-Гравюра.html"),
    join(here, "..", "..", "..", ".audit-tools", "g-parts", "02-defs.html"),
  ];
  const range = /    <!-- ИКОНКИ-АРТЫ:НАЧАЛО[^\n]*-->\r?\n[\s\S]*?<!-- ИКОНКИ-АРТЫ:КОНЕЦ -->/;
  for (const file of targets) {
    const text = readFileSync(file, "utf8");
    if (!range.test(text)) throw new Error(`${file}: нет маркеров ИКОНКИ-АРТЫ`);
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    writeFileSync(file, text.replace(range, () => artBlock().split("\n").join(eol)));
    console.log("спрайт обновлён:", file);
  }
}
