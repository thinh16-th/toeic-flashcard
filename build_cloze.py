#!/usr/bin/env python3
"""
build_cloze.py — đáp án nhiễu CỐ ĐỊNH cho dạng "Điền câu" (chọn từ điền chỗ trống), v1.23.3.

Vấn đề: app lấy 3 đáp án nhiễu ngẫu nhiên trong bộ (cùng loại từ) nên phần lớn là từ lạc đề, loại được
ngay mà không cần hiểu câu. Đề TOEIC Part 5/6 thật dùng bẫy có chủ đích: cùng họ từ / gần chữ
(responsive / responsible), cùng chủ đề nhưng sai collocation, nghĩa gần nhưng sai sắc thái.
File đề gốc (Boost_Vocab_TOEIC_Reading_TEST*.docx) chỉ có bài đọc + bảng từ khoá, KHÔNG có phương án
(A)–(D), nên đáp án nhiễu được DUYỆT từng câu (subagent đọc câu) từ chính kho từ TOEIC của bộ
(ưu tiên từ có trong bộ, cùng chủ đề) + bẫy họ từ / gần chữ, ghi ở cloze_review.json (sửa tay được):
  {id: {"opts": [3 từ đã chia đúng dạng của token], "why": {từ: vì sao sai (tiếng Anh)},
        "trap": {từ: "family" | "lookalike" | "collocation" | "meaning"}}}
  opts rỗng = câu không ra được bẫy chắc chắn sai → app quay về chọn ngẫu nhiên như cũ.

Bước:
  python build_cloze.py --export DIR   ghi DIR/cloze_*.json: {id, word, token, pos, theme, blank, meaning, avoid, deck}
  python build_cloze.py                ghi assets/cloze.json = {"w": {id: [[nhiễu...], {nhiễu: vì_sao_sai}, {nhiễu: loại_bẫy}]}}
App: đáp án đúng + 3 nhiễu cố định, đánh dấu đúng rồi xáo thứ tự mỗi lần hiện.
"""
from __future__ import annotations

import argparse
import json
import random
import re
from pathlib import Path

from build_ctxsyn import find_token, strip_paren

HERE = Path(__file__).resolve().parent
VOCAB = HERE / "vocab.json"
CSYN_REVIEW = HERE / "ctxsyn_review.json"
REVIEW = HERE / "cloze_review.json"
OUT = HERE / "assets" / "cloze.json"
BATCH = 210
DECK_CAND = 40
TRAPS = {"family", "lookalike", "collocation", "meaning"}


def _list(x) -> list:
    """Trường dạng chuỗi repr list (vocab.json) hoặc list."""
    if isinstance(x, list):
        return x
    try:
        return json.loads(str(x).replace("'", '"'))
    except ValueError:
        return []


def pos_of(e: dict) -> str:
    """Loại từ chính, như posOf()[0] của app."""
    p = _list(e.get("pos"))
    return p[0] if p else "n"


def meaning(e: dict) -> str:
    """Cột đồng nghĩa chung của từ."""
    s = e.get("senses")
    if isinstance(s, str):
        try:
            s = eval(s, {"__builtins__": {}})   # repr Python do build_vocab ghi, chỉ chứa dict/list/str
        except Exception:
            s = []
    return "; ".join(f'{x["pos"]}. {x["syn"]}' for x in s or [])


def items() -> list[dict]:
    """Mục từ ra được câu Điền câu (điều kiện như tsCan('mcc') của app)."""
    vocab = json.loads(VOCAB.read_text(encoding="utf-8"))
    csyn = json.loads(CSYN_REVIEW.read_text(encoding="utf-8")) if CSYN_REVIEW.exists() else {}
    by_pos: dict[str, list[dict]] = {}
    for e in vocab:
        if len(strip_paren(e["word"])) <= 24:
            by_pos.setdefault(pos_of(e), []).append(e)
    out = []
    for e in vocab:
        w = strip_paren(e["word"])
        tok = find_token(e.get("example") or "", e["word"])
        if not tok or len(w) > 24:
            continue
        rng = random.Random(e["id"])
        pool = [c for c in by_pos.get(pos_of(e), []) if c["id"] != e["id"] and strip_paren(c["word"]).lower() != w.lower()]
        same = [c for c in pool if c.get("theme") == e.get("theme")]
        rest = [c for c in pool if c.get("theme") != e.get("theme")]
        rng.shuffle(same); rng.shuffle(rest)
        deck = [strip_paren(c["word"]) for c in (same + rest)[:DECK_CAND]]
        r = csyn.get(e["id"]) or {}
        out.append({"id": e["id"], "word": w, "token": tok, "pos": pos_of(e), "theme": e.get("theme"),
                    "blank": re.sub(r"\b" + re.escape(tok) + r"\b", "____", e["example"], count=1), "meaning": meaning(e),
                    "avoid": r.get("ok") or [], "deck": deck})
    return out


def export(outdir: Path) -> None:
    """Ghi các lô để duyệt."""
    rows = items()
    outdir.mkdir(parents=True, exist_ok=True)
    for k in range(0, len(rows), BATCH):
        (outdir / f"cloze_{k // BATCH + 1:02d}.json").write_text(json.dumps(rows[k:k + BATCH], ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"{len(rows)} câu → {(len(rows) + BATCH - 1) // BATCH} lô ở {outdir}")


def apply() -> None:
    """Ghép bản duyệt → assets/cloze.json; in tóm tắt."""
    review = json.loads(REVIEW.read_text(encoding="utf-8"))
    vocab_words = {strip_paren(e["word"]).lower() for e in json.loads(VOCAB.read_text(encoding="utf-8"))}
    res, drop, deck_n, traps = {}, 0, 0, {}
    for it in items():
        r = review.get(it["id"])
        if not r:
            continue
        bad = {it["token"].lower(), it["word"].lower()} | {x.lower() for x in it["avoid"]}
        opts, seen = [], set()
        for x in r.get("opts") or []:
            x = str(x).strip()
            if x and len(x) <= 28 and x.lower() not in bad and x.lower() not in seen:
                seen.add(x.lower()); opts.append(x)
        if len(opts) < 3:
            drop += bool(r.get("opts"))
            continue
        opts = opts[:3]
        why = {o: str((r.get("why") or {}).get(o, "")).strip() for o in opts}
        trap = {o: t for o in opts if (t := str((r.get("trap") or {}).get(o, ""))) in TRAPS}
        res[it["id"]] = [opts, {o: n for o, n in why.items() if n}, trap]
        deck_n += sum(o.lower() in vocab_words for o in opts)
        for t in trap.values():
            traps[t] = traps.get(t, 0) + 1
    OUT.write_text(json.dumps({"_src": "fixed TOEIC-style distractors reviewed per example sentence", "w": res}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(res)} câu có 3 nhiễu cố định ({deck_n} nhiễu là từ trong bộ), bỏ {drop} bản duyệt thiếu · bẫy {traps} · {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--export", type=Path, help="thư mục ghi lô để duyệt")
    a = ap.parse_args()
    export(a.export) if a.export else apply()
