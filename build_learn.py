#!/usr/bin/env python3
"""
build_learn.py — dữ liệu enrich cho luồng "Học từ" (spec docs/SPEC-v1.24-hoc-tu.md §7, plan E0).

Mỗi từ được bổ sung: nghĩa tiếng Việt theo từng nghĩa (vi), gốc từ (morph), họ từ (family), cụm từ đi kèm (colloc),
tình huống nói (situ), nhãn nguồn/duyệt (q). Nội dung do người/AI sinh theo LÔ, script này chỉ xuất lô, kiểm, gộp, dựng.

Bước:
  python build_learn.py export --wave 1 [--size 40]      ghi enrich/batches/w1_001.json … (đầu vào cho người/AI sinh)
  (sinh → enrich/out/w1_001.json = {"items": {id: {vi, morph, family, colloc, situ}}})
  python build_learn.py check enrich/out/w1_001.json     kiểm schema + quy tắc; chi tiết lỗi ở enrich/reports/
  python build_learn.py merge [--force]                  gộp enrich/out/*.json (đạt kiểm) vào vocab_learn.json
  python build_learn.py sample --wave 1 --n 30           ghi enrich/reports/sample_w1.md để user duyệt mẫu
  python build_learn.py review --ids a,b,c --by thinh    đánh dấu đã duyệt (q.rev)
  python build_learn.py stats                            độ phủ theo đợt / trường
  python build_learn.py build                            ghi assets/learn.json (app tải khi mở Học từ, không nhúng index.html)

Đợt: 1 = HF 316 · 2 = count ≥ 2 (không HF) · 3 = phần còn lại.
"""
from __future__ import annotations

import argparse
import json
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
VOCAB = HERE / "vocab.json"
EX_VI = HERE / "vocab_example_vi.json"
LEARN = HERE / "vocab_learn.json"
OUT = HERE / "assets" / "learn.json"
ENR = HERE / "enrich"
BATCH_DIR, OUT_DIR, REP_DIR = ENR / "batches", ENR / "out", ENR / "reports"
POS_OK = {"n", "v", "adj", "adv", "prep", "conj", "det", "pron", "phr", "phr.v"}
FAMILY_POS = {"n", "v", "adj", "adv"}

RULES = """Sinh dữ liệu học từ TOEIC cho người Việt (trình độ ~550–750). Mỗi id trong "items" trả về MỘT object:
- vi: [{"pos": <đúng pos của từng phần tử trong senses, cùng thứ tự>, "m": "<nghĩa Việt>"}] — mỗi sense đúng 1 phần tử.
  m: 1–2 nghĩa ngăn bởi dấu phẩy, mỗi nghĩa ≤ 5 từ, theo NGỮ CẢNH CÔNG SỞ/TOEIC và khớp câu example nếu có.
  Không giải thích dài, không lặp lại tiếng Anh, viết thường (trừ tên riêng).
- morph: [{"p": "<mảnh chữ>", "m": "<nghĩa Việt ngắn>"}] CHỈ khi cấu tạo trong suốt (re+schedule, un+avail+able,
  employ+ee). Các mảnh ghép lại phải ra đúng chữ word (bỏ qua chữ e/y rơi khi ghép, vd "us"+"able" = usable được).
  Từ đơn, từ mượn mờ nghĩa, cụm từ (phr, phr.v) → [] . 2–4 mảnh.
- family: [{"w": "<từ>", "pos": "n|v|adj|adv", "en": "<nghĩa Anh ngắn 2–6 từ>", "vi": "<nghĩa Việt ≤ 5 từ/nghĩa>"}]
  dạng khác của CÙNG gốc, có thật và thông dụng (ưu tiên dạng có trong 3.330 từ), xếp hữu ích trước, ≤ 5, không gồm chính word.
  Cụm từ → []. (en/vi thêm từ v1.25.1: hiện ở bảng dưới cây họ từ, slide A3.)
- colloc: 2–4 cụm đi kèm tự nhiên hay gặp trong TOEIC, mỗi cụm 2–5 từ, PHẢI chứa word (hoặc dạng chia của nó):
  [{"c": "<cụm tiếng Anh>", "vi": "<nghĩa Việt ≤ 6 từ>"}]. Ưu tiên cụm có trong colloc_cand / example.
  Với id là cụm từ: cho 2–3 cụm/câu ngắn chứa cụm đó.
- situ: {"vi": "<tình huống công sở/du lịch ≤ 20 từ, mô tả việc cần nói, có từ Việt tương ứng>", "en": "<câu mẫu ≤ 15 từ chứa word>"}.
Không thương hiệu thật, không tên người thật. Chỉ trả JSON thuần đúng schema: {"items": {"<id>": {...}, ...}} đủ mọi id của lô."""


def load(p: Path, default=None):
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


def dump(p: Path, obj, compact=False) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    txt = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) if compact else json.dumps(obj, ensure_ascii=False, indent=1)
    p.write_text(txt + "\n", encoding="utf-8")


def wave_of(e: dict) -> int:
    return 1 if e["hf"] else 2 if e["count"] >= 2 else 3


def by_priority(e: dict):
    return (not e["hf"], -e["count"], e["id"])


def forms(word: str) -> set[str]:
    """Các dạng chia thường gặp (đủ để kiểm cụm có chứa từ; không cần hoàn hảo)."""
    w = word.lower()
    out = {w, w + "s", w + "es", w + "ed", w + "d", w + "ing", w + "er", w + "ly"}
    if w.endswith("e"):
        out |= {w[:-1] + "ing", w[:-1] + "ion"}
    if w.endswith("y"):
        out |= {w[:-1] + "ies", w[:-1] + "ied"}
    if re.search(r"[^aeiou][aeiou][bdgklmnprt]$", w):
        out |= {w + w[-1] + "ed", w + w[-1] + "ing"}
    return out


def contains_word(text: str, word: str) -> bool:
    """Câu/cụm có chứa từ (hoặc mọi chữ của cụm từ, cho phép chia dạng chữ đầu)."""
    toks = re.findall(r"[a-z]+", text.lower())
    parts = re.findall(r"[a-z]+", word.lower())
    if not parts:
        return False
    if len(parts) == 1:
        return any(t in forms(parts[0]) for t in toks)
    head = forms(parts[0])
    return any(t in head for t in toks) and all(p in toks for p in parts[1:])


def colloc_cand(e: dict) -> list[str]:
    """Cụm ứng viên: n-gram ±2 quanh từ trong câu ví dụ."""
    ex = e.get("example") or ""
    toks = re.findall(r"[A-Za-z][A-Za-z'-]*", ex)
    low = [t.lower() for t in toks]
    word = re.sub(r"\s*\(.*?\)", "", e["word"]).strip()
    first = re.findall(r"[a-z]+", word.lower())
    if not first:
        return []
    fs = forms(first[0])
    out = []
    for i, t in enumerate(low):
        if t in fs:
            a, b = max(0, i - 2), min(len(toks), i + len(first) + 2)
            out.append(" ".join(toks[a:b]))
    return out[:3]


def entries() -> list[dict]:
    return load(VOCAB)


# ------------------------------------------------------------------ export
def cmd_export(a) -> None:
    exvi = load(EX_VI, {})
    learn = load(LEARN, {})
    todo = [e for e in sorted(entries(), key=by_priority) if wave_of(e) == a.wave and e["id"] not in learn]
    BATCH_DIR.mkdir(parents=True, exist_ok=True)
    n = 0
    for i in range(0, len(todo), a.size):
        n += 1
        items = []
        for e in todo[i:i + a.size]:
            items.append({
                "id": e["id"], "word": re.sub(r"\s*\(.*?\)", "", e["word"]).strip(), "pos": e["pos"],
                "senses": e["senses"], "theme": e["theme"], "example": e.get("example", ""),
                "example_vi": (exvi.get(e["id"]) or {}).get("vi", ""), "colloc_cand": colloc_cand(e),
            })
        dump(BATCH_DIR / f"w{a.wave}_{n:03d}.json", {"rules": RULES, "items": items})
    print(f"đợt {a.wave}: {len(todo)} từ chưa enrich → {n} lô ở {BATCH_DIR.relative_to(HERE)}")


# ------------------------------------------------------------------ check
def check_item(e: dict, it: dict) -> tuple[list[str], list[str]]:
    """Trả (lỗi, cảnh báo) cho một mục."""
    err, warn = [], []
    word = re.sub(r"\s*\(.*?\)", "", e["word"]).strip()
    senses = e["senses"]
    vi = it.get("vi")
    if not isinstance(vi, list) or len(vi) != len(senses):
        err.append(f"vi: cần {len(senses)} phần tử theo senses")
    else:
        for s, v in zip(senses, vi):
            if not isinstance(v, dict) or v.get("pos") != s["pos"]:
                err.append(f"vi: pos {v.get('pos') if isinstance(v, dict) else v!r} ≠ {s['pos']}")
            elif not v.get("m") or any(len(x.split()) > 5 for x in v["m"].split(",")):
                err.append(f"vi: nghĩa rỗng hoặc > 5 từ: {v.get('m')!r}")
    morph = it.get("morph", [])
    if not isinstance(morph, list):
        err.append("morph: phải là list")
    elif morph:
        joined = "".join(m.get("p", "") for m in morph).lower().replace("-", "")
        if not (2 <= len(morph) <= 4):
            err.append("morph: 2–4 mảnh")
        if joined != word.lower() and not (abs(len(joined) - len(word)) <= 2 and joined[:3] == word.lower()[:3]):
            warn.append(f"morph: ghép '{joined}' ≠ '{word}'")
        if any(not m.get("m") for m in morph):
            err.append("morph: thiếu nghĩa mảnh")
    fam = it.get("family", [])
    if not isinstance(fam, list) or len(fam) > 5 or any(f.get("pos") not in FAMILY_POS or not f.get("w") for f in fam):
        err.append("family: ≤ 5, pos n|v|adj|adv")
    elif any(f["w"].lower() == word.lower() for f in fam):
        warn.append("family: có chính word")
    elif any(not f.get("en") or not f.get("vi") for f in fam):
        warn.append("family: thiếu nghĩa en/vi")
    col = it.get("colloc")
    if not isinstance(col, list) or not (2 <= len(col) <= 4):
        err.append("colloc: cần 2–4 cụm")
    else:
        for c in col:
            if not c.get("c") or not c.get("vi"):
                err.append("colloc: thiếu c/vi")
            elif not contains_word(c["c"], word):
                err.append(f"colloc: '{c['c']}' không chứa '{word}'")
            elif len(c["c"].split()) > 7:
                warn.append(f"colloc: '{c['c']}' dài")
    situ = it.get("situ")
    if not isinstance(situ, dict) or not situ.get("vi") or not situ.get("en"):
        err.append("situ: thiếu vi/en")
    else:
        if not contains_word(situ["en"], word):
            err.append(f"situ.en không chứa '{word}'")
        if len(situ["en"].split()) > 15:
            warn.append("situ.en > 15 từ")
    return err, warn


def check_file(p: Path, quiet=False) -> tuple[dict, int]:
    """Kiểm một file lô; trả (mục đạt, số lỗi). Ghi báo cáo chi tiết."""
    by_id = {e["id"]: e for e in entries()}
    data = load(p) or {}
    items = data.get("items", {})
    ok, lines, n_err, n_warn = {}, [f"# check {p.name}", ""], 0, 0
    batch = load(BATCH_DIR / p.name, {}) or {}
    want = [x["id"] for x in batch.get("items", [])]
    missing = [i for i in want if i not in items]
    if missing:
        lines.append(f"- THIẾU {len(missing)} id: {', '.join(missing)}")
        n_err += len(missing)
    for k, it in items.items():
        e = by_id.get(k)
        if not e:
            lines.append(f"- `{k}`: id không có trong vocab.json")
            n_err += 1
            continue
        err, warn = check_item(e, it)
        n_err += len(err)
        n_warn += len(warn)
        for m in err:
            lines.append(f"- LỖI `{k}`: {m}")
        for m in warn:
            lines.append(f"- cảnh báo `{k}`: {m}")
        if not err:
            ok[k] = it
    dump_md(REP_DIR / (p.stem + ".md"), lines)
    if not quiet:
        print(f"{p.name}: {len(items)} mục · đạt {len(ok)} · lỗi {n_err} · cảnh báo {n_warn} · thiếu {len(missing)}"
              f" → {(REP_DIR / (p.stem + '.md')).relative_to(HERE)}")
    return ok, n_err


def dump_md(p: Path, lines: list[str]) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text("\n".join(lines) + "\n", encoding="utf-8")


def cmd_check(a) -> None:
    bad = 0
    for f in a.files:
        _, n = check_file(Path(f))
        bad += n
    sys.exit(1 if bad else 0)


# ------------------------------------------------------------------ merge / review / stats / build
def cmd_merge(a) -> None:
    learn = load(LEARN, {})
    add = upd = skip = 0
    for p in sorted(OUT_DIR.glob("*.json")):
        ok, _ = check_file(p, quiet=True)
        wave = int(p.stem.split("_")[0][1:]) if p.stem.startswith("w") else 0
        for k, it in ok.items():
            old = learn.get(k)
            if old and old.get("q", {}).get("rev") and not a.force:
                skip += 1
                continue
            it = {f: it[f] for f in ("vi", "morph", "family", "colloc", "situ") if f in it}
            it["q"] = {"src": "llm", "rev": "", "wave": wave}
            upd += bool(old)
            add += not old
            learn[k] = it
    dump(LEARN, dict(sorted(learn.items())))
    print(f"merge: thêm {add} · cập nhật {upd} · giữ bản đã duyệt {skip} · tổng {len(learn)} → {LEARN.name}")


def cmd_review(a) -> None:
    learn = load(LEARN, {})
    ids = [x.strip() for x in a.ids.split(",") if x.strip()]
    n = 0
    for k in ids:
        if k in learn:
            learn[k].setdefault("q", {})["rev"] = a.by
            n += 1
    dump(LEARN, learn)
    print(f"đã duyệt {n}/{len(ids)} id")


def cmd_sample(a) -> None:
    learn = load(LEARN, {})
    by_id = {e["id"]: e for e in entries()}
    pool = [k for k, v in learn.items() if v.get("q", {}).get("wave") == a.wave]
    random.Random(a.seed).shuffle(pool)
    pick = sorted(pool[:a.n])
    L = [f"# Mẫu duyệt đợt {a.wave} — {len(pick)}/{len(pool)} từ (seed {a.seed})", "",
         "Đánh dấu dòng sai bằng ✗ + ghi đúng. Duyệt xong: `python build_learn.py review --ids <id,…> --by thinh`.", ""]
    for k in pick:
        v, e = learn[k], by_id[k]
        L.append(f"## {e['word']}  ·  {', '.join(e['pos'])}  ·  {e['def']}")
        L.append("- Nghĩa: " + " | ".join(f"({x['pos']}) {x['m']}" for x in v["vi"]))
        if v.get("morph"):
            L.append("- Cấu tạo: " + " + ".join(f"{m['p']} ({m['m']})" for m in v["morph"]))
        if v.get("family"):
            L.append("- Họ từ: " + ", ".join(f"{f['w']} ({f['pos']})" for f in v["family"]))
        L.append("- Cụm: " + " · ".join(f"{c['c']} = {c['vi']}" for c in v["colloc"]))
        L.append(f"- Tình huống: {v['situ']['vi']} → *{v['situ']['en']}*")
        if e.get("example"):
            L.append(f"- Câu ETS: {e['example']}")
        L.append("")
    dump_md(REP_DIR / f"sample_w{a.wave}.md", L)
    print(f"→ {(REP_DIR / f'sample_w{a.wave}.md').relative_to(HERE)}")


def cmd_stats(a) -> None:
    learn = load(LEARN, {})
    es = entries()
    for w in (1, 2, 3):
        ids = [e["id"] for e in es if wave_of(e) == w]
        have = [k for k in ids if k in learn]
        rev = sum(1 for k in have if learn[k].get("q", {}).get("rev"))
        f = {x: sum(1 for k in have if learn[k].get(x)) for x in ("morph", "family", "colloc", "situ")}
        print(f"đợt {w}: {len(have)}/{len(ids)} có vi · duyệt {rev} · " + " · ".join(f"{k} {v}" for k, v in f.items()))


def cmd_build(a) -> None:
    learn = load(LEARN, {})
    out = {}
    for k, v in learn.items():
        o = {f: v[f] for f in ("vi", "morph", "family", "colloc", "situ") if v.get(f)}
        if not v.get("q", {}).get("rev"):
            o["u"] = 1          # chưa duyệt: app hiện chấm nhỏ
        out[k] = o
    dump(OUT, {"_src": "vocab_learn.json (build_learn.py)", "w": out}, compact=True)
    print(f"→ {OUT.relative_to(HERE)}: {len(out)} từ · {OUT.stat().st_size // 1024} KB")


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("export"); p.add_argument("--wave", type=int, required=True); p.add_argument("--size", type=int, default=40)
    p = sp.add_parser("check"); p.add_argument("files", nargs="+")
    p = sp.add_parser("merge"); p.add_argument("--force", action="store_true")
    p = sp.add_parser("review"); p.add_argument("--ids", required=True); p.add_argument("--by", required=True)
    p = sp.add_parser("sample"); p.add_argument("--wave", type=int, default=1); p.add_argument("--n", type=int, default=30); p.add_argument("--seed", type=int, default=7)
    sp.add_parser("stats")
    sp.add_parser("build")
    a = ap.parse_args(argv)
    {"export": cmd_export, "check": cmd_check, "merge": cmd_merge, "review": cmd_review, "sample": cmd_sample,
     "stats": cmd_stats, "build": cmd_build}[a.cmd](a)


if __name__ == "__main__":
    main()
