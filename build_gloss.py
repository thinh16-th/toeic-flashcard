#!/usr/bin/env python3
"""
build_gloss.py — định nghĩa tiếng Anh theo nghĩa (WordNet 3.0) cho Tự ra đề (v1.23).

Vấn đề: vocab.json chỉ có chùm đồng nghĩa; hỏi "nghĩa của từ" bằng chùm đồng nghĩa không có câu
là nông, vì nghĩa (và đồng nghĩa) đổi theo ngữ cảnh. Cách làm: lấy câu ví dụ TOEIC của từ làm
ngữ cảnh, liệt kê các nghĩa WordNet cùng loại từ, rồi DUYỆT từng câu: nghĩa nào đúng trong câu,
nghĩa nào chắc chắn sai trong câu (dùng làm đáp án nhiễu). Thuật toán tự khớp sai ~1/5 nên không
dùng thẳng; bản duyệt nằm ở gloss_review.json (sửa tay được, như vocab_enrich.json).

Bước:
  python build_gloss.py --export DIR   ghi DIR/cand_*.json: {id, word, pos, syn, example, g:[gloss...]}
  (duyệt → gloss_review.json = {id: {"ok": i | -1, "bad": [j, ...], "vi": "...", "en": "...", "use": {j: "..."}}}; i, j là chỉ số trong g;
   vi/en = giải thích chỉ ra chữ manh mối trong câu, hiện sau khi trả lời; use = nghĩa sai j dùng trong ngữ cảnh nào (tiếng Anh, có ví dụ))
  python build_gloss.py                ghi assets/gloss.json = {"_src", "w": {id: [gloss_đúng, [gloss_sai...], giải_thích_vi, giải_thích_en, {gloss_sai: dùng_khi}?]}}
App tải assets/gloss.json khi mở Tự ra đề (fetch, không nhúng vào index.html).

Cần: pip install nltk && python -c "import nltk; nltk.download('wordnet')"
WordNet 3.0 (c) 2006 Princeton University, WordNet License (cho phép dùng, sao chép, phân phối kèm ghi nguồn).
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from nltk.corpus import wordnet as wn

HERE = Path(__file__).resolve().parent
VOCAB = HERE / "vocab.json"
REVIEW = HERE / "gloss_review.json"
OUT = HERE / "assets" / "gloss.json"
POS_WN = {"n": ["n"], "v": ["v"], "phr.v": ["v"], "adj": ["a", "s"], "adv": ["r"]}
MAX_SENSES = 8
BATCH = 210


def strip_paren(s: str) -> str:
    """Bỏ phần trong ngoặc như app (stripParen)."""
    return re.sub(r"\s*\([^)]*\)", "", s).strip()


def clean_gloss(g: str) -> str:
    """Viết hoa chữ đầu, chấm câu cuối, bỏ trích dẫn/tên người WordNet gắn sau gloss."""
    g = re.sub(r';?\s*"[^"]*"', "", g)
    g = re.sub(r";\s*-\s*[A-Z][\w .]+$", "", g)
    g = re.sub(r",?\s*(e\.g\.|i\.e\.|as in)[,:]?\s*$", "", g).strip()
    g = re.sub(r"[\s;,]+$", "", g)   # "Reach a goal, e.g.," -> "Reach a goal"
    return (g[:1].upper() + g[1:] + ("" if g.endswith(".") else ".")) if g else ""


def candidates(e: dict) -> list[str]:
    """Gloss các nghĩa WordNet cùng loại từ của mục từ (trùng lặp bỏ, tối đa MAX_SENSES)."""
    if not e.get("example") or len(e.get("senses") or []) != 1:
        return []
    head = strip_paren(e["word"]).lower().split("/")[0].strip().replace(" ", "_")
    out, seen = [], set()
    for ss in wn.synsets(head):
        if ss.pos() not in POS_WN.get(e["senses"][0]["pos"], []):
            continue
        g = clean_gloss(ss.definition())
        if g and g.lower() not in seen and len(g) <= 160:
            seen.add(g.lower()); out.append(g)
        if len(out) >= MAX_SENSES:
            break
    return out


def export(outdir: Path) -> None:
    """Ghi các lô ứng viên để duyệt."""
    vocab = json.loads(VOCAB.read_text(encoding="utf-8"))
    rows = []
    for e in vocab:
        g = candidates(e)
        if g:
            rows.append({"id": e["id"], "word": e["word"], "pos": e["senses"][0]["pos"], "syn": e["senses"][0]["syn"], "example": e["example"], "g": g})
    outdir.mkdir(parents=True, exist_ok=True)
    for k in range(0, len(rows), BATCH):
        (outdir / f"cand_{k // BATCH + 1:02d}.json").write_text(json.dumps(rows[k:k + BATCH], ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"{len(rows)} từ, {sum(len(r['g']) for r in rows)} nghĩa → {(len(rows) + BATCH - 1) // BATCH} lô ở {outdir}")


def apply() -> None:
    """Ghép bản duyệt với ứng viên → assets/gloss.json; in tóm tắt."""
    vocab = json.loads(VOCAB.read_text(encoding="utf-8"))
    review = json.loads(REVIEW.read_text(encoding="utf-8"))
    res, ctx = {}, 0
    for e in vocab:
        r = review.get(e["id"])
        g = candidates(e)
        if not r or not g or not isinstance(r.get("ok"), int) or not 0 <= r["ok"] < len(g):
            continue
        bad = [g[j] for j in r.get("bad", []) if isinstance(j, int) and 0 <= j < len(g) and j != r["ok"]]
        use = {g[int(j)]: str(n).strip() for j, n in (r.get("use") or {}).items() if str(j).isdigit() and int(j) < len(g) and g[int(j)] in bad and str(n).strip()}
        en = str(r.get("en") or "").strip()   # app hiện giải thích tiếng Anh; bản vi chỉ ghi khi thiếu en (giữ trong file duyệt)
        res[e["id"]] = [g[r["ok"]], bad, "" if en else str(r.get("vi") or "").strip(), en] + ([use] if use else [])
        ctx += len(bad) >= 2
    data = {"_src": "WordNet 3.0, Princeton University (wordnet.princeton.edu), WordNet License; sense picked per TOEIC example sentence", "w": res}
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(res)} từ có định nghĩa đúng theo câu, {ctx} từ đủ >= 2 nghĩa sai để hỏi nghĩa trong ngữ cảnh · {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--export", type=Path, help="thư mục ghi lô ứng viên để duyệt")
    a = ap.parse_args()
    export(a.export) if a.export else apply()
