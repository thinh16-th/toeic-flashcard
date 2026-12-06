#!/usr/bin/env python3
"""
build_icons.py — chép icon minh hoạ từ vựng (bộ G03-word-icons) vào app: assets/words/ + manifest.json.

Khớp từ: slug của vocab.json `word` (chữ thường, cắt tại "(", ký tự khác a-z0-9 → "_", bỏ "_" hai đầu) = khoá
`items` trong manifest nguồn. Chỉ gắn khi icon minh hoạ ĐÚNG nghĩa của mục từ trong bộ (luật asset: không trang trí):
- mặc định cần loại từ có danh từ (n), hoặc tính từ cảm xúc có icon khuôn mặt (calm, delighted…);
- SKIP = các mục đã kiểm tay mà icon là nghĩa khác (goal = khung thành nhưng nghĩa là "mục tiêu", ship (v) = gửi hàng…);
- KEEP = động từ đã kiểm tay mà icon đúng nghĩa (recycle, celebrate, repair).
Icon thu về 128 px (hiển thị ≤ 88 px), đường dẫn assets/words/<thư mục chủ đề nguồn>/<tên>.png.
Từ chưa có hình riêng → icon NHÓM khái niệm (concepts.json: groups[g].words_toeic = mục từ gán vào nhóm theo nghĩa);
từ cụ thể còn trong hàng chờ vẽ (_todo_draw.json) tạm dùng nhóm theo chủ đề của bộ (THEME_GROUP) đến khi agy vẽ xong.
Ghi assets/words/manifest.json = {"set", "items": {vocab_id: đường dẫn}, "labels": {đường dẫn icon nhóm: [nhãn vi, nhãn en]}}
và chép CREDITS.md (giấy phép emoji MIT/Apache-2.0).

Usage: python build_icons.py [--src DIR]   (mặc định SRC bên dưới)
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
SRC = Path(r"C:/Users/MCGAAW/Documents/Claude - Copy/Project Cowork/Agent research/Visualize/G03-word-icons")
VOCAB = HERE / "vocab.json"
DST = HERE / "assets" / "words"
SIZE = 128
# icon là nghĩa khác của từ (đã xem từng hình 03/12)
SKIP = {"bear (costs)", "book", "house", "market", "rose (rise)", "seal", "ship", "store", "mobile", "captain",
        "chain (of stores)", "head", "plant", "tin", "stop", "party (in dining)", "library (digital)", "goal",
        "wing (of building)", "engineer", "landscape"}
# nhóm tạm cho từ cụ thể đang chờ vẽ (theo chủ đề của bộ từ)
THEME_GROUP = {"Business & Management": "organization", "Events & Media": "event", "Office & Admin": "document",
               "Retail & Customer Service": "trade", "HR & Recruitment": "work", "Real Estate & Construction": "make",
               "Manufacturing & Logistics": "make", "Travel & Transport": "move", "Marketing & Sales": "promote",
               "Finance & Accounting": "money", "Hospitality & Dining": "event", "Technology & IT": "tech",
               "Health & Medicine": "health", "General": "quality"}
KEEP = {"recycle", "celebrate", "repair", "announce", "deliver", "praise (v.)", "attach", "upload", "calm", "confusing", "delicious", "disappointed", "satisfied", "first-aid"}


def slug(w: str) -> str:
    """Khoá icon của một mục từ."""
    return re.sub(r"[^a-z0-9]+", "_", w.lower().split("(")[0]).strip("_")


def main(src: Path) -> None:
    """Chép icon được dùng + ghi manifest; in tóm tắt."""
    items = json.loads((src / "manifest.json").read_text(encoding="utf-8"))["items"]
    out, skipped = {}, []
    for e in json.loads(VOCAB.read_text(encoding="utf-8")):
        k = slug(e["word"])
        if k not in items:
            continue
        if e["word"] in SKIP or ("n" not in (e.get("pos") or []) and e["word"] not in KEEP):
            skipped.append(e["word"]); continue
        f = items[k]["file"]
        dst = DST / f
        if not dst.exists():
            dst.parent.mkdir(parents=True, exist_ok=True)
            Image.open(src / f).convert("RGBA").resize((SIZE, SIZE), Image.LANCZOS).save(dst, optimize=True)
        out[e["id"]] = f
    # icon nhóm cho mục chưa có hình riêng
    cj = json.loads((src / "concepts.json").read_text(encoding="utf-8"))["groups"]
    todo = json.loads((src / "_todo_draw.json").read_text(encoding="utf-8"))["items"]
    by_word = {w: g for g, G in cj.items() for w in G.get("words_toeic", [])}
    labels, n_grp, n_tmp = {}, 0, 0
    for e in json.loads(VOCAB.read_text(encoding="utf-8")):
        if e["id"] in out:
            continue
        g = by_word.get(e["word"])
        if not g and e["word"] in todo:
            g = THEME_GROUP.get(e.get("theme")); n_tmp += 1
        if not g:
            continue
        G = cj[g]; f = items[G["icon"]]["file"]
        dst = DST / f
        if not dst.exists():
            dst.parent.mkdir(parents=True, exist_ok=True)
            Image.open(src / f).convert("RGBA").resize((SIZE, SIZE), Image.LANCZOS).save(dst, optimize=True)
        out[e["id"]] = f; labels[f] = [G["label"], G.get("label_en", G["label"])]; n_grp += 1
    used = set(out.values())
    for p in DST.rglob("*.png"):   # icon không còn dùng
        if p.relative_to(DST).as_posix() not in used:
            p.unlink()
    shutil.copyfile(src / "CREDITS.md", DST / "CREDITS.md")
    (DST / "manifest.json").write_text(json.dumps({"set": "G03-word-icons", "items": out, "labels": labels}, ensure_ascii=False, indent=0), encoding="utf-8")
    kb = sum(p.stat().st_size for p in DST.rglob("*.png")) // 1024
    print(f"icon nhóm: {n_grp} mục ({n_tmp} tạm, chờ vẽ)")
    nv = len(json.loads(VOCAB.read_text(encoding="utf-8")))
    print(f"còn thiếu: {nv - len(out)} / {nv}")
    print(f"{len(out)} từ có icon ({len(used)} hình, {kb} KB), bỏ {len(skipped)} mục khác nghĩa: {', '.join(skipped)}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", type=Path, default=SRC, help="thư mục G03-word-icons")
    main(ap.parse_args().src)
