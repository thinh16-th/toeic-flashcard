#!/usr/bin/env python3
"""
build_practice.py — kiểm và dựng câu Luyện đề, bài Ngữ pháp, danh sách chặng: practice_src/*.json → assets/practice/*.json.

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
TAGS = {1: {"person", "thing"}, 3: {"main", "detail", "infer", "next", "graph"}, 4: {"main", "detail", "infer", "next", "graph"}, 6: {"form", "verb", "prep", "conj", "pron", "vocab", "sent"}, 7: {"main", "detail", "infer", "near", "cross"}, 5: {"form", "verb", "prep", "conj", "pron", "vocab"}, 2: {"who", "when", "why", "yesno", "tag", "state"}}
N_OPT = {1: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4, 2: 3}
# Giọng đọc Part 3, 4: Mỹ (A), Anh (B), Úc (U); F = nữ, M = nam
VOICES = {"AF": "en-US-AvaNeural", "AM": "en-US-AndrewNeural", "BF": "en-GB-HollieNeural", "BM": "en-GB-OliverNeural",
          "UF": "en-AU-NatashaNeural", "UM": "en-AU-WilliamMultilingualNeural"}


def load(part: int) -> list:
    """Nguồn của một Part: part3.json rồi part3_de2.json, part3_de3.json… nối tiếp (mã câu cũ không đổi)."""
    out = []
    for f in [SRC / f"part{part}.json", *sorted(SRC.glob(f"part{part}_de*.json"))]:
        out += json.loads(f.read_text(encoding="utf-8"))
    return out


def build_tests(built: dict) -> tuple[list[dict], list[str]]:
    """Đề 1, Đề 2 cố định, không trùng câu. Part 2, 5 chia đều theo dạng; các Part khác cắt theo thứ tự nguồn."""
    need, forms = {1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54}, [{}, {}]
    for part, n in need.items():
        rows = built[part]
        if part in (2, 5):
            half: list[list] = [[], []]
            for tag in sorted(TAGS[part]):
                for i, x in enumerate(r for r in rows if r["tag"] == tag):
                    half[i % 2].append(x["id"])
            for f in (0, 1):
                random.Random(f"de-{part}-{f}").shuffle(half[f])
                forms[f][part] = half[f][:n]
            continue
        size = {1: 6, 3: 13, 4: 10, 6: 4, 7: 16}[part]
        for f in (0, 1):
            forms[f][part] = [i["id"] for r in rows[f * size:(f + 1) * size] for i in r.get("items", [r])]
    errs = [f"đề {f + 1} Part {p}: {len(forms[f].get(p, []))} câu, cần {n}" for f in (0, 1) for p, n in need.items() if len(forms[f][p]) != n]
    flat = [i for f in forms for ids in f.values() for i in ids]
    return forms, errs + ([] if len(flat) == len(set(flat)) else ["hai đề trùng câu"])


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
    rows, out, errs, seen = load(part), [], [], set()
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


def build_part1() -> tuple[list[dict], list[str]]:
    """Part 1: tranh + 4 câu mô tả. x của đáp án đúng = mô tả tranh."""
    out, errs = [], []
    for i, (img, opts, tag, scene, ovi, bad) in enumerate(load(1)):
        qid = f"p1-{i + 1:03d}"
        if tag not in TAGS[1] or len({o.lower() for o in opts}) != 4 or len(ovi) != 4 or len(bad) != 3 or not (OUT / "p1" / img).exists():
            errs.append(f"{qid}: câu lỗi hoặc thiếu tranh {img}")
            continue
        o = order(1, i)
        out.append({"id": qid, "tag": tag, "img": img, "q": "", "vi": "", "o": [opts[k] for k in o], "ov": [ovi[k] for k in o], "a": o.index(0),
                    "x": [scene if k == 0 else bad[k - 1] for k in o]})
    return out, errs


def build_sets(part: int) -> tuple[list[dict], list[str]]:
    """Part 3, 4 (lời thoại) và Part 6, 7 (bài đọc) kèm câu hỏi. Mã câu = số bài × 10 + số câu (p6-032 = bài 3 câu 2)."""
    out, errs, k = [], [], 0
    for si, s in enumerate(load(part)):
        name, items = f"part{part} bài {si + 1}", []
        audio = part in (3, 4)
        if audio:
            if {ln[0] for ln in s["lines"]} != set(s["voices"]) or not set(s["voices"].values()) <= VOICES.keys() or any(len(ln) != 3 or not all(ln) for ln in s["lines"]):
                errs.append(f"{name}: lời thoại hoặc giọng đọc sai")
            if any(i[0] == "graph" for i in s["items"]) != ("graphic" in s):
                errs.append(f"{name}: câu nhìn bảng và bảng không đi cùng nhau")
            s["docs"], s["vi"] = s.get("graphic", []), [ln[2] for ln in s["lines"]]
        text = json.dumps(s["docs"], ensure_ascii=False)
        gaps = re.findall(r"\[\[(\d)\]\]", text)
        if gaps != ([str(i + 1) for i in range(len(s["items"]))] if part == 6 else []):
            errs.append(f"{name}: chỗ trống không khớp số câu {gaps}")
        if not s["title"] or not s["vi"] or not all(s["vi"]) or not 1 <= len(s["items"]) <= 9:
            errs.append(f"{name}: thiếu tên, bản dịch hoặc sai số câu")
        for i, r in enumerate(s["items"]):
            tag, q, opts, vi, why, bad = (r[0], "", r[1], "", r[2], r[3]) if part == 6 else r
            qid = f"p{part}-{(si + 1) * 10 + i + 1:03d}"
            if tag not in TAGS[part] or len(opts) != 4 or len({x.lower() for x in opts}) != 4 or len(bad) != 3 or not all([why, *bad]) or (part == 7 and not (q and vi)):
                errs.append(f"{qid}: câu lỗi")
                continue
            o = order(part, k)
            k += 1
            items.append({"id": qid, "tag": tag, "n": i + 1, "q": q, "vi": vi, "o": [opts[j] for j in o], "a": o.index(0), "x": [why if j == 0 else bad[j - 1] for j in o]})
        extra = {"lines": [[ln[0], VOICES[s["voices"][ln[0]]], ln[1], ln[2]] for ln in s["lines"]]} if audio else {"vi": s["vi"]}
        out.append({"title": s["title"], "docs": s["docs"], **extra, "items": items})
    return out, errs


def build_grammar() -> tuple[list[dict], list[str]]:
    """Bài ngữ pháp: mỗi bài đúng 6 câu (mã g01-01…). Đáp án đúng trong nguồn đứng đầu như Part 5."""
    out, errs, seen = [], [], set()
    for li, g in enumerate(json.loads((SRC / "grammar.json").read_text(encoding="utf-8"))):
        if g["id"] != f"g{li + 1:02d}" or g["tag"] not in TAGS[5] or len(g["points"]) != 3 or len(g["items"]) != 6:
            errs.append(f"{g['id']}: sai mã, dạng, số ý (3) hoặc số câu (6)")
            continue
        if any(len(p) != 4 or not all(p) for p in g["points"]) or not all(g[k] for k in ("group", "title", "key", "trap")):
            errs.append(f"{g['id']}: có ô trống trong phần bài giảng")
        items = []
        for k, r in enumerate(g["items"]):
            qid = f"{g['id']}-{k + 1:02d}"
            q, opts, vi, why, bad = r
            if q.count("___") != 1 or len({o.lower() for o in opts}) != 4 or len(opts) != 4 or len(bad) != 3 or not all([vi, why, *bad]) or q in seen:
                errs.append(f"{qid}: câu lỗi hoặc trùng")
                continue
            seen.add(q)
            o = order(5, li * 6 + k)
            items.append({"id": qid, "tag": g["tag"], "q": q, "o": [opts[j] for j in o], "a": o.index(0), "vi": vi, "x": [why if j == 0 else bad[j - 1] for j in o]})
        out.append({**{k: g[k] for k in ("id", "group", "tag", "title", "key", "points", "trap")}, "items": items})
    return out, errs


def build_road() -> tuple[list[dict], list[str]]:
    """Danh sách chặng cố định: mỗi từ có bài học phải nằm trong đúng một chặng."""
    road = json.loads((SRC / "road.json").read_text(encoding="utf-8"))
    learn = {k for k, v in json.loads((HERE / "assets" / "learn.json").read_text(encoding="utf-8"))["w"].items() if v.get("vi")}
    cnt = Counter(w for s in road for w in s["w"])
    errs = [f"road: từ lặp {w}" for w, n in cnt.items() if n > 1] + [f"road: từ không có bài học {w}" for w in cnt.keys() - learn]
    if learn - cnt.keys():
        print(f"[ROAD] Chưa xếp vào chặng: {sorted(learn - cnt.keys())[:10]} (thêm chặng mới ở CUỐI road.json)")
    return road, errs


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
    built[1], e = build_part1()
    errs += e
    print(f"[PART 1] {len(built[1])} tranh")
    for part in (3, 4, 6, 7):
        built[part], e = build_sets(part)
        errs += e
        flat = [i for s in built[part] for i in s["items"]]
        print(f"[PART {part}] {len(built[part])} bài, {len(flat)} câu | vị trí đáp án {dict(sorted(Counter(x['a'] for x in flat).items()))} | dạng {dict(Counter(x['tag'] for x in flat))}")
    for name, fn in (("grammar", build_grammar), ("road", build_road)):
        built[name], e = fn()
        errs += e
        print(f"[{name.upper()}] {len(built[name])} mục")
    if not errs:
        built["tests"], errs = build_tests(built)
        print("[TESTS] Đề 1, Đề 2")
    for e in errs:
        print("  LOI", e)
    if errs:
        return 1
    if args.dry_run:
        print(f"[DRY-RUN] Sẽ ghi vào: {OUT}")
        return 0
    OUT.mkdir(parents=True, exist_ok=True)
    for part, items in built.items():
        (OUT / (f"part{part}.json" if isinstance(part, int) else f"{part}.json")).write_text(json.dumps(items, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"[OUTPUT] {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
