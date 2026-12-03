#!/usr/bin/env python3
"""
build_ctxsyn.py — đồng nghĩa THEO CÂU ví dụ TOEIC cho dạng "Gần nghĩa nhất / Đồng nghĩa trong câu" (v1.23.1).

Vấn đề: cột đồng nghĩa của bộ từ (vocab_enrich.json, senses[].syn) là đồng nghĩa chung của từ, không theo
câu ví dụ: deliver = "bring, hand over" nhưng câu là "deliver one of the later speeches" (đọc bài phát biểu).
Hỏi "từ trong câu gần nghĩa nhất với" bằng cột này thì có câu sai. Cách làm như build_gloss.py: xuất từng
câu, DUYỆT (subagent đọc câu) ra ctxsyn_review.json, sửa tay được:
  {id: {"ok": [...], "bad": [...], "vi": "...", "en": "..."}}
  ok  = đồng nghĩa thay được đúng chữ token trong câu (đã chia đúng dạng của token), tối đa 3
  bad = đáp án nhiễu: ưu tiên nghĩa KHÁC của chính từ đó (bẫy kiểu Part 7), chắc chắn sai trong câu, đã chia dạng
  vi/en = giải thích chỉ chữ manh mối trong câu
  use = {đáp án nhiễu: vì sao sai (tiếng Anh): nghĩa đó dùng ở ngữ cảnh nào + ví dụ / sai ngữ pháp, collocation / câu thiếu tự nhiên}
  ok rỗng = câu không có đồng nghĩa thay được → không ra câu đồng nghĩa cho từ này.

Bước:
  python build_ctxsyn.py --export DIR   ghi DIR/syn_*.json: {id, word, token, syn, example}
  python build_ctxsyn.py                ghi assets/ctxsyn.json = {"w": {id: [[ok...], [bad...], vi, en, {bad: vì_sao_sai}?]}}
Cột đồng nghĩa gốc (thẻ học) giữ nguyên; app chỉ dùng ctxsyn cho câu hỏi đặt trong câu.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
VOCAB = HERE / "vocab.json"
REVIEW = HERE / "ctxsyn_review.json"
OUT = HERE / "assets" / "ctxsyn.json"
BATCH = 210


def strip_paren(s: str) -> str:
    """Bỏ phần trong ngoặc như app (stripParen)."""
    return re.sub(r"\s*\([^)]*\)", "", s).strip()


def find_token(example: str, word: str) -> str | None:
    """Chữ của từ trong câu, cùng luật với findToken của app (đuôi s/es/ed/d/ing ở chữ cuối)."""
    if not example:
        return None
    base = [re.escape(w) for w in strip_paren(word).lower().split()]
    if not base:
        return None
    base[-1] += "(?:s|es|ed|d|ing)?"
    m = re.search(r"\b" + r"\s+".join(base) + r"\b", example, re.I)
    return m.group(0) if m else None


def items() -> list[dict]:
    """Mục từ có câu ví dụ chứa được token."""
    out = []
    for e in json.loads(VOCAB.read_text(encoding="utf-8")):
        tok = find_token(e.get("example") or "", e["word"])
        if tok:
            out.append({"id": e["id"], "word": e["word"], "token": tok,
                        "syn": "; ".join(f'{s["pos"]}. {s["syn"]}' for s in e.get("senses") or []), "example": e["example"]})
    return out


def export(outdir: Path) -> None:
    """Ghi các lô để duyệt."""
    rows = items()
    outdir.mkdir(parents=True, exist_ok=True)
    for k in range(0, len(rows), BATCH):
        (outdir / f"syn_{k // BATCH + 1:02d}.json").write_text(json.dumps(rows[k:k + BATCH], ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"{len(rows)} câu → {(len(rows) + BATCH - 1) // BATCH} lô ở {outdir}")


def clean(xs, tok: str) -> list[str]:
    """Chuỗi ngắn, khác token, bỏ trùng."""
    out, seen = [], {tok.lower()}
    for x in xs if isinstance(xs, list) else []:
        x = str(x).strip()
        if x and len(x) <= 32 and x.lower() not in seen:
            seen.add(x.lower()); out.append(x)
    return out


def apply() -> None:
    """Ghép bản duyệt → assets/ctxsyn.json; in tóm tắt."""
    review = json.loads(REVIEW.read_text(encoding="utf-8"))
    res, quiz = {}, 0
    for it in items():
        r = review.get(it["id"])
        if not r:
            continue
        ok = clean(r.get("ok"), it["token"])[:3]
        bad = [x for x in clean(r.get("bad"), it["token"]) if x.lower() not in {o.lower() for o in ok}]
        if not ok:
            continue
        use = {b: str(n).strip() for b, n in (r.get("use") or {}).items() if b in bad and str(n).strip()}
        en = str(r.get("en") or "").strip()   # app hiện giải thích tiếng Anh; bản vi chỉ ghi khi thiếu en (giữ trong file duyệt)
        res[it["id"]] = [ok, bad, "" if en else str(r.get("vi") or "").strip(), en] + ([use] if use else [])
        quiz += len(bad) >= 3
    OUT.write_text(json.dumps({"_src": "per-sentence synonyms reviewed against each TOEIC example", "w": res}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(res)} câu có đồng nghĩa theo câu, {quiz} câu đủ 3 đáp án nhiễu · {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--export", type=Path, help="thư mục ghi lô để duyệt")
    a = ap.parse_args()
    export(a.export) if a.export else apply()
