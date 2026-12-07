#!/usr/bin/env python3
"""Нарезка сгенерированного листа иконок в PNG с прозрачным фоном.

Лист — квадратная сетка N x N на ровном хромакей-зелёном фоне (промты — в PROMPTS.md рядом).
Ячейки читаются слева направо, сверху вниз; имена — NAMES (словарь иконок кита),
последние ячейки могут быть пустыми. Без OUT_DIR пишет в папку набора, где лежит сам.

    <python из .audit-tools/.venv> -I -X utf8 slice.py SHEET [OUT_DIR] [--size 64]

После нарезки: node design-system/_build/build.mjs — стори-бук заберёт новые файлы.

Что делает с каждым знаком:
  * хромакей: в краевой полосе пиксель — смесь знака с известным фоном; альфа и цвет
    знака раскрываются из этой смеси (края не зеленят, свечения не дают каймы);
  * зелёные участки самого знака (зелье, трава) смесью не считаются;
  * даунскейл Lanczos в premultiplied-alpha (без примеси фона в края);
  * цвет края «подплывает» в прозрачные пиксели — браузерный билинейный фильтр
    не даёт тёмного ореола.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

# порядок ячеек листа = порядок словаря в стори «Иконки»
NAMES = [
    "heart", "flame", "gold", "silver", "gem",
    "sword", "shield", "paw", "march", "arena", "den",
    "crown", "quill", "scroll", "fire", "bolt", "thread",
    "eye", "moon", "herbs", "house", "market", "anvil",
    "idol", "people", "potion", "clock", "speed", "staff",
    "ring", "coat", "spin", "up", "down", "check",
]
BARK = (0x16, 0x11, 0x09)    # --bark: фон экрана
INSET = (0x26, 0x20, 0x15)   # --inset: утопленная вставка


def dilate(mask: np.ndarray, radius: int) -> np.ndarray:
    out = mask.copy()
    for _ in range(radius):
        grown = out.copy()
        grown[1:, :] |= out[:-1, :]
        grown[:-1, :] |= out[1:, :]
        grown[:, 1:] |= out[:, :-1]
        grown[:, :-1] |= out[:, 1:]
        out = grown
    return out


def key_out(rgbf: np.ndarray, key_lo: int, bg_margin: int, edge: int) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """RGB float -> (premultiplied RGB, альфа, цвет фона)."""
    border = np.concatenate([
        rgbf[:8].reshape(-1, 3), rgbf[-8:].reshape(-1, 3), rgbf[:, :8].reshape(-1, 3), rgbf[:, -8:].reshape(-1, 3),
    ])
    bg = np.median(border, axis=0)
    r, g, b = rgbf[..., 0], rgbf[..., 1], rgbf[..., 2]
    top = np.maximum(r, b)
    excess = g - top
    bg_excess = float(bg[1] - max(bg[0], bg[2]))
    # фон у каждой генерации свой оттенок: порог отсчитываем от измеренного фона, а не от константы
    is_bg = excess >= bg_excess - bg_margin
    band = dilate(is_bg, edge) & ~is_bg

    # краевая полоса: альфа — доля знака в смеси с фоном, цвет знака — смесь минус доля фона
    alpha_band = np.clip((bg_excess - excess) / (bg_excess - key_lo), 0, 1)
    unmix = np.clip((rgbf - (1 - alpha_band)[..., None] * bg) / np.maximum(alpha_band, 0.05)[..., None], 0, 255)
    # зелёные участки самого знака: R заметно больше B (у фона, каймы и свечений — наоборот)
    legit_green = (r - b >= 30) & (excess <= 72)
    alpha_band = np.where(legit_green, 1.0, alpha_band)
    unmix = np.where(legit_green[..., None], rgbf, unmix)
    alpha_band = np.where(alpha_band < 0.03, 0.0, alpha_band)

    fg = np.where(band[..., None], unmix, rgbf)
    alpha = np.where(band, alpha_band, np.where(is_bg, 0.0, 1.0)).astype(np.float32)
    # JPEG тянет зелёную хрому в тёмный контур у края — подрезаем
    fg[..., 1] = np.where(top < 110, np.minimum(fg[..., 1], top + 8), fg[..., 1])
    return fg * alpha[..., None], alpha, bg


def find_bands(occupied: np.ndarray, expected: int, axis: str, limit: int) -> list[tuple[int, int]]:
    """Полосы контента по проекции занятости: [start, end) для каждой полосы.

    Пустых замыкающих рядов (колонок) в проекции нет — дополняем их пустыми полосами,
    чтобы номер ячейки не съехал.
    """
    bands: list[tuple[int, int]] = []
    start = None
    for i, flag in enumerate(occupied):
        if flag and start is None:
            start = i
        elif not flag and start is not None:
            bands.append((start, i))
            start = None
    if start is not None:
        bands.append((start, len(occupied)))
    if len(bands) > expected:
        raise SystemExit(f"ось {axis}: полос {len(bands)}, ожидалось не больше {expected}: {bands}")
    return bands + [(limit, limit)] * (expected - len(bands))


def cell_bounds(bands: list[tuple[int, int]], limit: int) -> list[tuple[int, int]]:
    """Границы ячеек — середины промежутков между полосами."""
    out = []
    for k, (start, end) in enumerate(bands):
        left = 0 if k == 0 else (bands[k - 1][1] + start) // 2
        right = limit if k == len(bands) - 1 else (end + bands[k + 1][0]) // 2
        out.append((left, right))
    return out


def bleed(rgb: np.ndarray, alpha: np.ndarray, iterations: int = 8) -> np.ndarray:
    """Прозрачным пикселям — цвет ближайшего плотного края."""
    valid = alpha >= 0.5
    out = np.where(valid[..., None], rgb, 0).astype(np.float32)
    known = valid.astype(np.float32)
    for _ in range(iterations):
        pad_c = np.pad(out * known[..., None], ((1, 1), (1, 1), (0, 0)))
        pad_w = np.pad(known, ((1, 1), (1, 1)))
        acc = pad_c[:-2, 1:-1] + pad_c[2:, 1:-1] + pad_c[1:-1, :-2] + pad_c[1:-1, 2:]
        wsum = pad_w[:-2, 1:-1] + pad_w[2:, 1:-1] + pad_w[1:-1, :-2] + pad_w[1:-1, 2:]
        got = wsum > 0
        out = np.where(valid[..., None], out, np.where(got[..., None], acc / np.maximum(wsum, 1e-6)[..., None], out))
        known = np.where(valid, 1.0, got.astype(np.float32))
    return out


def resample(pm: np.ndarray, alpha: np.ndarray, size: int) -> np.ndarray:
    """Premultiplied RGBA полного размера -> RGBA uint8 size x size."""
    lanczos = Image.Resampling.LANCZOS
    channels = [np.asarray(Image.fromarray(pm[..., i], "F").resize((size, size), lanczos)) for i in range(3)]
    small_a = np.clip(np.asarray(Image.fromarray(alpha, "F").resize((size, size), lanczos)), 0, 1)
    rgb = np.clip(np.stack(channels, -1), 0, 255)
    rgb = np.where(small_a[..., None] > 1e-4, rgb / np.maximum(small_a, 1e-4)[..., None], 0)
    rgb = np.clip(bleed(rgb, small_a), 0, 255)
    return np.dstack([rgb, small_a * 255 + 0.5]).astype(np.uint8)


def preview(tiles: dict[str, np.ndarray], path: Path, names: list[str], grid: int, size: int) -> None:
    """Контрольный лист: крупно (x3, nearest) на «коре» + мелкие размеры на «вставке»."""
    big = size * 3
    cell_w, cell_h = big + 150, big + 24
    rows = -(-len(names) // grid)
    sheet = Image.new("RGB", (grid * cell_w, rows * cell_h), INSET)
    draw = ImageDraw.Draw(sheet)
    for idx, name in enumerate(names):
        if name not in tiles:
            continue
        row, col = divmod(idx, grid)
        x, y = col * cell_w, row * cell_h
        draw.rectangle([x, y, x + big + 23, y + cell_h - 1], fill=BARK)
        tile = Image.fromarray(tiles[name], "RGBA")
        zoomed = tile.resize((big, big), Image.Resampling.NEAREST)
        sheet.paste(zoomed, (x + 12, y + 12), zoomed)
        offset = y + 12
        for small in (30, 18, 15):
            tiny = tile.resize((small, small), Image.Resampling.LANCZOS)
            shown = tiny.resize((small * 3, small * 3), Image.Resampling.NEAREST)
            sheet.paste(shown, (x + big + 48, offset), shown)
            offset += small * 3 + 12
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("sheet", type=Path)
    ap.add_argument("out", type=Path, nargs="?", default=Path(__file__).resolve().parent,
                    help="куда писать PNG (по умолчанию — папка набора, где лежит скрипт)")
    ap.add_argument("--size", type=int, default=64, help="сторона итогового PNG")
    ap.add_argument("--grid", type=int, default=6, help="число строк и колонок листа")
    ap.add_argument("--names", default=",".join(NAMES), help="имена ячеек через запятую, по порядку")
    ap.add_argument("--only", help="записать только эти имена через запятую (остальные только в отчёте)")
    ap.add_argument("--fit", type=int, default=72, help="длинная сторона знака, %% холста (0 — держать масштаб листа)")
    ap.add_argument("--key-lo", type=int, default=30, help="G-max(R,B) в краевой полосе: ниже — непрозрачно")
    ap.add_argument("--bg-margin", type=int, default=18, help="насколько G-max(R,B) может отставать от фона и оставаться фоном")
    ap.add_argument("--edge", type=int, default=40, help="ширина краевой полосы, px (хватает на свечения)")
    ap.add_argument("--preview", type=Path, help="куда сохранить контрольный лист")
    args = ap.parse_args()

    names = [n.strip() for n in args.names.split(",") if n.strip()]
    only = {n.strip() for n in args.only.split(",")} if args.only else None

    rgb = np.asarray(Image.open(args.sheet).convert("RGB")).astype(np.float32)
    height, width = rgb.shape[:2]
    pm, alpha, bg = key_out(rgb, args.key_lo, args.bg_margin, args.edge)
    solid = alpha > 0.5

    cols = find_bands(solid.sum(axis=0) > 0, args.grid, "x", width)
    rows = find_bands(solid.sum(axis=1) > 0, args.grid, "y", height)
    xs, ys = cell_bounds(cols, width), cell_bounds(rows, height)
    pitch = int(round(np.median([right - left for left, right in xs if right - left > 0]
                                + [bottom - top for top, bottom in ys if bottom - top > 0])))
    print(f"лист {width}x{height}: шаг сетки {pitch} px, фон {bg.round().astype(int).tolist()}, "
          f"занято колонок {sum(1 for s, e in cols if e > s)}, строк {sum(1 for s, e in rows if e > s)}")

    args.out.mkdir(parents=True, exist_ok=True)
    tiles: dict[str, np.ndarray] = {}
    issues: list[str] = []
    for row_idx, (top, bottom) in enumerate(ys):
        for col_idx, (left, right) in enumerate(xs):
            idx = row_idx * args.grid + col_idx
            if idx >= len(names):
                if solid[top:bottom, left:right].any():
                    issues.append(f"ячейка {idx + 1} должна быть пустой, а в ней есть контент")
                continue
            cell_solid = solid[top:bottom, left:right]
            if not cell_solid.any():
                issues.append(f"ячейка {idx + 1} ({names[idx]}): пусто")
                continue
            cell_y, cell_x = np.nonzero(cell_solid)
            bw, bh = cell_x.max() - cell_x.min() + 1, cell_y.max() - cell_y.min() + 1
            center_x, center_y = (cell_x.min() + cell_x.max() + 1) / 2, (cell_y.min() + cell_y.max() + 1) / 2
            # нормализация веса: длинная сторона знака занимает --fit % холста;
            # масштаб относительно шага листа ограничен, чтобы не раздувать/не мельчить чрезмерно
            side = pitch
            if args.fit:
                side = int(round(max(bw, bh) * 100 / args.fit))
                side = max(int(pitch / 1.4), min(side, int(pitch / 0.8)))
            x0 = max(left, min(int(round(left + center_x - side / 2)), right - side))
            y0 = max(top, min(int(round(top + center_y - side / 2)), bottom - side))
            crop_w, crop_h = min(side, right - left), min(side, bottom - top)
            canvas_pm = np.zeros((side, side, 3), np.float32)
            canvas_a = np.zeros((side, side), np.float32)
            off_x, off_y = (side - crop_w) // 2, (side - crop_h) // 2
            canvas_pm[off_y:off_y + crop_h, off_x:off_x + crop_w] = pm[y0:y0 + crop_h, x0:x0 + crop_w]
            canvas_a[off_y:off_y + crop_h, off_x:off_x + crop_w] = alpha[y0:y0 + crop_h, x0:x0 + crop_w]

            name = names[idx]
            tile = resample(canvas_pm, canvas_a, args.size)
            tiles[name] = tile
            if only is None or name in only:
                Image.fromarray(tile, "RGBA").save(args.out / f"{name}.png", optimize=True)

            opaque = tile[..., 3] >= 16
            oy, ox = np.nonzero(opaque)
            margins = [int(ox.min()), int(oy.min()), int(args.size - 1 - ox.max()), int(args.size - 1 - oy.max())]
            fill = (int(ox.max() - ox.min() + 1) / args.size, int(oy.max() - oy.min() + 1) / args.size)
            flag = ""
            if min(margins) < 2:
                flag = "  <-- впритык к краю"
                issues.append(f"{name}: знак упирается в край холста ({margins})")
            print(f"{idx + 1:>2} {name:<7} исходно {bw:>3}x{bh:<3} масштаб x{pitch / side:.2f} "
                  f"заполнение {fill[0]:.0%}x{fill[1]:.0%} поля {margins}{flag}")

    if args.preview:
        preview(tiles, args.preview, names, args.grid, args.size)
        print(f"контрольный лист: {args.preview}")
    if issues:
        print("ПРОБЛЕМЫ:\n  " + "\n  ".join(issues))
        return 1
    written = len(tiles) if only is None else len(only & tiles.keys())
    print(f"готово: в листе {len(tiles)} знаков, записано {written} в {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
