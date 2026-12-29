#!/usr/bin/env python3
"""
build_practice.py — kiểm và dựng câu Luyện đề: practice_src/part{5,2}.json → assets/practice/part{5,2}.json.

Trong file nguồn, đáp án đúng LUÔN đứng đầu. Script xếp lại vị trí A/B/C/D: cố định theo số thứ tự câu
(thêm câu ở cuối không làm đổi câu cũ) và chia đều.
Mã câu = số thứ tự (p5-001): chỉ thêm vào CUỐI file nguồn, không chèn hay xoá giữa chừng.

Chạy:
    python build_practice.py             # kiểm rồi ghi
    python build_practice.py --dry-run   # chỉ kiểm
"""
from __future__ import annotations

import argparse
import json
import random
import re
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC, OUT = HERE / "practice_src", HERE / "assets" / "practice"
TAGS = {5: {"form", "verb", "prep", "conj", "pron", "vocab"}, 2: {"who", "when", "why", "yesno", "tag", "state"}}
N_OPT = {5: 4, 2: 3}


def order(part: int, i: int) -> list[int]:
    """Thứ tự lựa chọn của câu i. Mỗi khối N câu liên tiếp dùng đủ N vị trí cho đáp án đúng."""
    n = N_OPT[part]
    slots = list(range(n))
    random.Random(f"slot-{part}-{i // n}").shuffle(slots)
    rest = list(range(1, n))
    random.Random(f"rest-{part}-{i}").shuffle(rest)
    rest.insert(slots[i % n], 0)
    return rest


def build(part: int) -> tuple[list[dict], list[str]]:
    """Đọc nguồn, trả (câu đã dựng, danh sách lỗi)."""
    rows, out, errs, seen = json.loads((SRC / f"part{part}.json").read_text(encoding="utf-8")), [], [], set()
    n = N_OPT[part]
    for i, r in enumerate(rows):
        pid = f"p{part}-{i + 1:03d}"
        if len(r) != (6 if part == 5 else 7):
            errs.append(f"{pid}: sai số trường ({len(r)})")
            continue
        q, opts, tag, vi = r[:4]
        ovi, why, bad = (None, r[4], r[5]) if part == 5 else (r[4], r[5], r[6])
        if len(opts) != n or len({o.lower() for o in opts}) != n:
            errs.append(f"{pid}: cần {n} lựa chọn khác nhau")
            continue
        if len(bad) != n - 1 or (ovi is not None and len(ovi) != n):
            errs.append(f"{pid}: thiếu lời giải hoặc bản dịch lựa chọn")
            continue
        if part == 5 and q.count("___") != 1:
            errs.append(f"{pid}: cần đúng một chỗ trống")
        if tag not in TAGS[part]:
            errs.append(f"{pid}: dạng lạ {tag!r}")
        if not all(isinstance(t, str) and t.strip() for t in [q, vi, why, *opts, *bad, *(ovi or [])]):
            errs.append(f"{pid}: có ô trống")
        key = re.sub(r"\W+", " ", q.lower()).strip()
        if key in seen:
            errs.append(f"{pid}: trùng câu")
        seen.add(key)
        o = order(part, i)
        item = {"id": pid, "tag": tag, "q": q, "o": [opts[k] for k in o], "a": o.index(0), "vi": vi,
                "x": [why if k == 0 else bad[k - 1] for k in o]}
        if ovi is not None:
            item["ov"] = [ovi[k] for k in o]
        out.append(item)
    return out, errs


def main() -> int:
    """Chạy từ dòng lệnh; trả 1 nếu nguồn có lỗi (khi đó không ghi gì)."""
    ap = argparse.ArgumentParser(description="Dựng câu Luyện đề")
    ap.add_argument("--dry-run", action="store_true", help="Chỉ kiểm, không ghi")
    args = ap.parse_args()
    built, errs = {}, []
    for part in (5, 2):
        built[part], e = build(part)
        errs += e
        print(f"[PART {part}] {len(built[part])} câu | vị trí đáp án {dict(sorted(Counter(x['a'] for x in built[part]).items()))}"
              f" | dạng {dict(Counter(x['tag'] for x in built[part]))}")
    for e in errs:
        print("  LOI", e)
    if errs:
        return 1
    if args.dry_run:
        print(f"[DRY-RUN] Sẽ ghi vào: {OUT}")
        return 0
    OUT.mkdir(parents=True, exist_ok=True)
    for part, items in built.items():
        (OUT / f"part{part}.json").write_text(json.dumps(items, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"[OUTPUT] {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
