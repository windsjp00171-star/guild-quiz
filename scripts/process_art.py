"""立繪處理（SPEC 8.3）：去背 → 檢查角落浮水印 → 輸出 512px 寬的 WebP。

用法：python scripts/process_art.py [來源資料夾 art/raw] [輸出資料夾 public/art]

去背只移除「從圖片邊緣連得到的白色」，所以補師衣服上的白色不會被誤挖掉。
貼近純白的柔光（補師光暈、法師魔法）會依白的程度變成半透明，疊在深色背景上才自然。
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

CLASS_KEYS = ("knight", "healer", "mage", "rogue", "bard", "ranger")
OUT_WIDTH = 512
SOLID_BG = 245  # 三個色版都 >= 此值，且連到邊緣 → 一定是背景
GLOW_BG = 215  # 連到背景的淺色區：依白的程度決定透明度（柔光）
# 被線條圍住的純白洞（例如弓與弓弦之間）不會連到邊緣，需要個別指定：職業 -> 最小面積(px)
ENCLOSED_WHITE_MIN_AREA = {"ranger": 2000}
ENCLOSED_WHITE_LEVEL = 254
CORNER_RATIO = 0.09  # 角落檢查範圍（邊長比例）
WATERMARK_LEVEL = 247  # 角落出現比這更暗的像素，視為可能的浮水印


def corner_slices(h: int, w: int) -> dict[str, tuple[slice, slice]]:
    cz = int(min(h, w) * CORNER_RATIO)
    return {
        "左上": (slice(0, cz), slice(0, cz)),
        "右上": (slice(0, cz), slice(w - cz, w)),
        "左下": (slice(h - cz, h), slice(0, cz)),
        "右下": (slice(h - cz, h), slice(w - cz, w)),
    }


def clear_corner_marks(rgb: np.ndarray, name: str) -> np.ndarray:
    """角落若有可見雜點（疑似 AI 浮水印）就塗成白色，並印出提示。"""
    out = rgb.copy()
    darkest = out.min(axis=2)
    for label, (ys, xs) in corner_slices(*out.shape[:2]).items():
        hits = int((darkest[ys, xs] < WATERMARK_LEVEL).sum())
        if hits:
            print(f"  [{name}] {label}角有 {hits} 個非純白像素，已塗白（請目視確認）")
            out[ys, xs] = 255
    return out


def enclosed_white(whiteness: np.ndarray, min_area: int) -> np.ndarray:
    """沒連到邊緣、但面積夠大的純白區（被線條圍住的背景洞）。"""
    labels, count = ndimage.label(whiteness >= ENCLOSED_WHITE_LEVEL)
    areas = ndimage.sum(np.ones_like(labels), labels, range(1, count + 1))
    big = [i + 1 for i, area in enumerate(areas) if area >= min_area]
    return np.isin(labels, big)


def cut_background(rgb: np.ndarray, min_hole: int | None = None) -> np.ndarray:
    """回傳 RGBA。白底連通區變透明，柔光區變半透明。"""
    whiteness = rgb.min(axis=2).astype(np.float32)

    solid = ndimage.label(whiteness >= SOLID_BG)[0]
    edge_ids = np.unique(np.concatenate([solid[0], solid[-1], solid[:, 0], solid[:, -1]]))
    solid_bg = np.isin(solid, edge_ids[edge_ids > 0])
    if min_hole:
        solid_bg |= enclosed_white(whiteness, min_hole)

    # 柔光區：比較淺、且與純白背景相連（用膨脹來取得相連的淺色像素）
    light = whiteness >= GLOW_BG
    light_labels = ndimage.label(light | solid_bg)[0]
    bg_ids = np.unique(light_labels[solid_bg])
    glow_region = np.isin(light_labels, bg_ids[bg_ids > 0]) & ~solid_bg

    alpha = np.full(whiteness.shape, 255, dtype=np.float32)
    alpha[solid_bg] = 0
    # 越白越透明；GLOW_BG 以下完全不透明
    glow_alpha = (255 - whiteness) / (255 - GLOW_BG) * 255
    alpha[glow_region] = np.clip(glow_alpha[glow_region], 0, 255)

    # 去掉 1px 白邊並讓邊緣柔順
    alpha = ndimage.minimum_filter(alpha, size=3)
    alpha = ndimage.gaussian_filter(alpha, sigma=0.7)
    return np.dstack([rgb, np.clip(alpha, 0, 255).astype(np.uint8)])


def process_one(src: Path, dst: Path) -> None:
    rgb = np.array(Image.open(src).convert("RGB"))
    rgb = clear_corner_marks(rgb, src.stem)
    img = Image.fromarray(cut_background(rgb, ENCLOSED_WHITE_MIN_AREA.get(src.stem)), "RGBA")
    height = round(img.height * OUT_WIDTH / img.width)
    img = img.resize((OUT_WIDTH, height), Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    img.save(dst, "WEBP", quality=90, method=6)
    print(f"{src.name} -> {dst} ({img.width}x{img.height}, {dst.stat().st_size // 1024} KB)")


def main() -> int:
    src_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "art/raw")
    out_dir = Path(sys.argv[2] if len(sys.argv) > 2 else "public/art")
    missing = []
    for key in CLASS_KEYS:
        src = next((p for p in src_dir.glob(f"{key}.*")), None)
        if src is None:
            missing.append(key)
            continue
        process_one(src, out_dir / f"{key}.webp")
    if missing:
        print(f"找不到立繪：{', '.join(missing)}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
