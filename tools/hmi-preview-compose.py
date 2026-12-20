# MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT
"""
SiaPLC-HMI-Mini · компоновка канонических preview.png 360×200.

Вход: metrics.json + <id>.png в папке сырых снимков (DPR=2, сняты штатным
iframe-харнессом SiaWidgetInspector в headless Edge/CDP, см. hmi-preview-render.mjs).
Выход: <widget>/preview.png — непрозрачный RGB 360×200, фон #0d1626 (gridBg харнесса),
виджет целиком, contain, без искажения пропорций. Плюс контрольные листы и манифест
в Plans/_reports, если передан --sheets (или при --write по умолчанию).
"""
import argparse
import hashlib
import json
import os
import sys
from datetime import datetime
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageStat

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
DEFAULT_WIDGETS = PROJECT / "Standards" / "widgets"
DEFAULT_SHEETS = PROJECT.parent.parent.parent / "Plans" / "_reports"
BG = (13, 22, 38)  # #0d1626 — тот же нейтральный фон, что gridBg харнесса Inspector
W, H = 360, 200
PAD = 10

CONTROL10 = [
    ("action_button", "кнопка действия"),
    ("alarm", "индикатор/авария"),
    ("trend", "график"),
    ("hmi_table", "таблица"),
    ("hmi_form", "форма"),
    ("pressure", "шкала/манометр"),
    ("segclock", "часы"),
    ("hmi_wifi", "сеть/Wi-Fi"),
    ("car_speed", "автомобильный виджет"),
    ("web_header", "оформление/оболочка"),
]


def font(size):
    for name in ("C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"):
        if os.path.exists(name):
            return ImageFont.truetype(name, size)
    return ImageFont.load_default()


def compose_one(raw_path: Path) -> Image.Image:
    im = Image.open(raw_path)
    im.load()
    im = im.convert("RGB")
    rw, rh = im.size
    box_w, box_h = W - 2 * PAD, H - 2 * PAD
    k = min(box_w / rw, box_h / rh)
    nw, nh = max(1, round(rw * k)), max(1, round(rh * k))
    resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (W, H), BG)
    canvas.paste(resized, ((W - nw) // 2, (H - nh) // 2))
    return canvas


def png_bytes(im: Image.Image) -> bytes:
    from io import BytesIO
    buf = BytesIO()
    im.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def label(draw, x, y, text, fill=(226, 232, 240), size=15):
    draw.text((x, y), text, fill=fill, font=font(size))


def make_sheets(ids, previews, sheets_dir: Path):
    sheets_dir.mkdir(parents=True, exist_ok=True)
    f15, f22 = font(15), font(22)
    # Все 110: 4×6 карточек на лист, сам preview.png вставлен 1:1.
    per, cols, cw, ch = 24, 4, 380, 240
    made = []
    for part in range(0, len(ids), per):
        chunk = ids[part:part + per]
        rows = (len(chunk) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * cw, rows * ch + 10), (17, 24, 39))
        d = ImageDraw.Draw(sheet)
        for n, wid in enumerate(chunk):
            x = (n % cols) * cw + 10
            y = (n // cols) * ch + 8
            d.text((x, y), wid, fill=(226, 232, 240), font=f15)
            sheet.paste(previews[wid], (x, y + 22))
        p = sheets_dir / f"hmi-widget-pictures-sheet-{part // per + 1}.png"
        sheet.save(p, optimize=True)
        made.append(p.name)
    # Контрольная десятка — 2×5, крупно 1:1 с подписью класса.
    if all(wid in previews for wid, _ in CONTROL10):
        cols, cw, ch = 2, 400, 262
        sheet = Image.new("RGB", (cols * cw, 5 * ch + 10), (17, 24, 39))
        d = ImageDraw.Draw(sheet)
        for n, (wid, cls) in enumerate(CONTROL10):
            x = (n % cols) * cw + 12
            y = (n // cols) * ch + 8
            d.text((x, y), f"{wid} — {cls}", fill=(226, 232, 240), font=f15)
            sheet.paste(previews[wid], (x, y + 24))
        p = sheets_dir / "hmi-widget-pictures-control-10.png"
        sheet.save(p, optimize=True)
        made.append(p.name)
    return made


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", required=True)
    ap.add_argument("--write", action="store_true", help="писать preview.png рядом с widget.json")
    ap.add_argument("--out-dir", default="", help="вместо канонических путей: сложить 360×200 сюда")
    ap.add_argument("--sheets", default="", help="папка для контрольных листов (по умолчанию Plans/_reports)")
    ap.add_argument("--no-sheets", action="store_true")
    args = ap.parse_args()
    raw = Path(args.raw)
    metrics = json.loads((raw / "metrics.json").read_text(encoding="utf-8"))
    ids = sorted(metrics)
    out_dir = Path(args.out_dir) if args.out_dir else None
    previews = {}
    manifest = []
    errors = []
    for wid in ids:
        e = metrics[wid]
        if e.get("error"):
            errors.append(wid + ": " + str(e.get("error")))
            continue
        rp = raw / (wid + ".png")
        if not rp.exists():
            errors.append(wid + ": нет сырого снимка")
            continue
        try:
            im = compose_one(rp)
            if out_dir:
                out_dir.mkdir(parents=True, exist_ok=True)
                dest = out_dir / (wid + ".png")
            elif args.write:
                folder = Path(e.get("folder") or (DEFAULT_WIDGETS / e["rel"]))
                dest = folder / "preview.png"
            else:
                previews[wid] = im
                continue
            data = png_bytes(im)
            dest.write_bytes(data)
            # контрольное переоткрытие
            chk = Image.open(dest)
            chk.load()
            if chk.size != (W, H) or chk.mode != "RGB":
                errors.append(f"{wid}: итог {chk.size} {chk.mode}")
            previews[wid] = chk.convert("RGB")
            st = ImageStat.Stat(previews[wid])
            var = sum(st.stddev) / 3.0
            manifest.append({
                "id": wid, "rel": e.get("rel", ""), "viewport": e.get("viewport"),
                "preview": str(dest),
                "bytes": len(data),
                "sha256": hashlib.sha256(data).hexdigest(),
                "mtime": datetime.fromtimestamp(dest.stat().st_mtime).isoformat(timespec="seconds"),
                "width": W, "height": H, "mode": "RGB", "std": round(var, 2)
            })
        except Exception as ex:  # noqa: BLE001
            errors.append(f"{wid}: {ex!r}")
    hashes = {}
    for m in manifest:
        hashes.setdefault(m["sha256"], []).append(m["id"])
    dups = [v for v in hashes.values() if len(v) > 1]
    print(f"compose: записей {len(ids)}, preview {len(previews)}, манифест {len(manifest)}")
    if dups:
        print("ДУБЛИКАТЫ SHA-256:", dups)
    if errors:
        print("ОШИБКИ:")
        for s in errors:
            print("  " + s)
    sheets_dir = Path(args.sheets) if args.sheets else DEFAULT_SHEETS
    if not args.no_sheets and previews and (args.write or args.sheets or out_dir):
        made = make_sheets(ids, previews, sheets_dir)
        print("контрольные листы:", ", ".join(made))
    if manifest and not out_dir:
        mf = sheets_dir / "hmi-widget-pictures-manifest.json"
        if args.sheets or args.write:
            sheets_dir.mkdir(parents=True, exist_ok=True)
            mf.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
            print("манифест:", mf)
    if dups or errors:
        sys.exit(1)


if __name__ == "__main__":
    main()
