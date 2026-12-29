#!/usr/bin/env python3
"""
build_tts.py — tạo sẵn mp3 giọng Ava (edge-tts) cho từ, nghĩa, câu ví dụ, cụm từ hay đi kèm: assets/tts/<mã>.mp3 + manifest.json.

Đọc khối vocab-data đã nhúng trong index.html (đúng chữ app đang dùng) và cụm từ trong assets/learn.json,
nên chạy SAU build_vocab.py, build_learn.py và build_practice.py (câu nghe Luyện đề Part 1–4).
Mã file = FNV-1a 32 bit của câu đã chuẩn hoá; tts_key() phải khớp ttsKey() trong index.html.
Câu đã có mp3 thì bỏ qua: chạy lại chỉ tạo phần thiếu. Từ chưa có mp3, app tự dùng giọng trình duyệt.
Câu được gửi tới dịch vụ đọc của Microsoft khi tạo file.

Cần: pip install edge-tts, ffmpeg.

Usage:
    python build_tts.py                 # bộ thử: 316 từ high-frequency
    python build_tts.py --deck all      # cả 3.330 từ (ước khoảng 130 MB, hỏi user trước)
    python build_tts.py --dry-run       # chỉ đếm
"""
from __future__ import annotations

import argparse
import asyncio
import json
import re
import subprocess
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
HTML = HERE / "index.html"
LEARN = HERE / "assets" / "learn.json"
OUT = HERE / "assets" / "tts"
PRAC = HERE / "assets" / "practice"
VOICED: dict[str, str] = {}  # mã → giọng, cho câu không đọc bằng VOICE (hội thoại Part 3, 4)
VOICE = "en-US-AvaNeural"
WORKERS = 6
MAX_TRIES = 5  # dịch vụ edge-tts hay đóng kết nối tạm thời
# Câu cố định app dùng: số thứ tự lựa chọn, câu dẫn quiz, câu thử giọng trong Cài đặt
FIXED = ["One", "Two", "Three", "Four", "Which word has the same meaning?",
         "This is how your words will sound.", "example",
         "Please ensure that all forms are submitted by Friday."]


def strip_paren(text: str) -> str:
    """Bỏ phần trong ngoặc, giống stripParen() trong index.html."""
    return re.sub(r"\s*\([^)]*\)", "", text).strip()


def tts_key(text: str) -> str:
    """Mã FNV-1a 32 bit (hex 8 ký tự) của câu đã chuẩn hoá; khớp ttsKey() trong index.html."""
    norm = re.sub(r"\s+", " ", unicodedata.normalize("NFC", text)).strip().lower()
    h = 0x811C9DC5
    for b in norm.encode("utf-8"):
        h = ((h ^ b) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def short_def(text: str) -> str:
    """Rút gọn nghĩa cho đáp án quiz, giống shortDef() trong index.html."""
    t = re.sub(r"^[=≈]\s*", "", text)
    return re.sub(r",?\s+\S*$", "", t[:137]) + "…" if len(t) > 140 else t


def texts_of(e: dict, learn: dict) -> list[str]:
    """Các câu app đọc cho một từ: từ, nghĩa (mọi loại từ, nối "; "), nghĩa chính (đáp án quiz), câu ví dụ, cụm từ."""
    senses = [s["syn"] for s in e.get("senses") or []] or [e["def"]]
    raw = [e["word"], "; ".join(senses), short_def(senses[0]), e.get("example") or ""]
    raw += [c["c"] for c in (learn.get(e["id"]) or {}).get("colloc") or []]
    return [t for t in map(strip_paren, raw) if t]


def practice_texts() -> list[str]:
    """Câu nghe của Luyện đề Part 1, 2 (câu hỏi, lựa chọn, chữ A–D). Chạy sau build_practice.py."""
    items = [x for p in (1, 2) for x in json.loads((PRAC / f"part{p}.json").read_text(encoding="utf-8"))]
    return ["A", "B", "C", "D"] + [strip_paren(t) for x in items for t in [x["q"], *x["o"]] if t]


def voiced_texts() -> dict[str, str]:
    """Lời thoại Part 3, 4 theo giọng từng người. Mã = tts_key("giọng|câu"); giọng Ava dùng mã thường (khớp speak({as}) trong index.html)."""
    out = {}
    for p in (3, 4):
        for s in json.loads((PRAC / f"part{p}.json").read_text(encoding="utf-8")):
            for _, voice, text, _ in s["lines"]:
                k = tts_key(text if voice == VOICE else f"{voice}|{text}")
                out[k] = text
                VOICED[k] = voice
    return out


def collect(vocab: list[dict], learn: dict) -> dict[str, str]:
    """Gộp câu trùng thành {mã: câu}. Hai câu khác nhau trùng mã thì dừng."""
    out: dict[str, str] = {}
    for t in FIXED + practice_texts() + [t for e in vocab for t in texts_of(e, learn)]:
        k = tts_key(t)
        if k in out and tts_key(out[k]) == k and out[k].lower().split() != t.lower().split():
            raise SystemExit(f"[LOI] Trùng mã {k}: {out[k]!r} và {t!r}")
        out.setdefault(k, t)
    return {**voiced_texts(), **out}


def trim(path: Path) -> None:
    """Cắt im lặng đầu/cuối (dịch vụ chèn tới 1 giây) bằng stream copy, không nén lại. Không đo được thì để nguyên."""
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "silencedetect=n=-45dB:d=0.1", "-f", "null", "-"],
                         capture_output=True, text=True, errors="replace").stderr
    dur = re.search(r"Duration: (\d+):(\d+):([\d.]+)", log)
    if not dur:
        return
    total = int(dur[1]) * 3600 + int(dur[2]) * 60 + float(dur[3])
    spans = [(max(0.0, float(a)), float(b)) for a, b in
             re.findall(r"silence_start: (-?[\d.]+).*?silence_end: ([\d.]+)", log, re.S)]
    start = max(0.0, spans[0][1] - 0.08) if spans and spans[0][0] < 0.05 else 0.0
    end = min(total, spans[-1][0] + 0.15) if spans and spans[-1][1] > total - 0.1 else total
    if end - start < 0.2 or (start < 0.05 and total - end < 0.1):
        return
    out = path.with_suffix(".trim.mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.3f}", "-i", str(path), "-t", f"{end - start:.3f}",
                    "-c", "copy", "-write_xing", "0", str(out)], check=True)
    out.replace(path)


async def synth(todo: dict[str, str]) -> list[str]:
    """Tạo mp3 cho từng câu (ghi file tạm rồi đổi tên). Trả danh sách lỗi."""
    import edge_tts

    sem, errors, done = asyncio.Semaphore(WORKERS), [], 0

    async def one(key: str, text: str) -> None:
        nonlocal done
        part = OUT / f"{key}.part"
        async with sem:
            for attempt in range(1, MAX_TRIES + 1):
                try:
                    await edge_tts.Communicate(text, VOICED.get(key, VOICE)).save(str(part))
                    raw = part.with_suffix(".raw.mp3")
                    part.replace(raw)
                    await asyncio.to_thread(trim, raw)
                    raw.replace(OUT / f"{key}.mp3")
                    break
                except Exception as exc:  # lỗi mạng/dịch vụ đủ loại: thử lại, hết lượt thì báo
                    if attempt == MAX_TRIES:
                        part.unlink(missing_ok=True)
                        errors.append(f"{text[:60]!r}: {type(exc).__name__}: {exc}"[:200])
                    else:
                        await asyncio.sleep(2 * attempt)
        done += 1
        if done % 200 == 0:
            print(f"  {done}/{len(todo)}", flush=True)

    await asyncio.gather(*(one(k, t) for k, t in todo.items()))
    return errors


def main() -> int:
    """Chạy từ dòng lệnh; trả 1 nếu còn câu lỗi."""
    ap = argparse.ArgumentParser(description="Tạo mp3 giọng Ava cho app flashcard")
    ap.add_argument("--deck", choices=["hf", "all"], default="hf", help="hf = 316 từ (mặc định), all = cả bộ")
    ap.add_argument("--dry-run", action="store_true", help="Chỉ đếm, không tạo file")
    args = ap.parse_args()

    m = re.search(r'<script id="vocab-data"[^>]*>(.*?)</script>', HTML.read_text(encoding="utf-8"), re.S)
    if not m:
        raise SystemExit("[LOI] Không thấy khối vocab-data trong index.html")
    vocab = [e for e in json.loads(m.group(1)) if args.deck == "all" or e.get("hf")]
    want = collect(vocab, json.loads(LEARN.read_text(encoding="utf-8"))["w"])
    todo = {k: t for k, t in want.items() if not (OUT / f"{k}.mp3").exists()}
    print(f"[TTS] {len(vocab)} từ | {len(want)} câu, {sum(map(len, want.values()))} ký tự | cần tạo {len(todo)}")
    if args.dry_run:
        return 0
    OUT.mkdir(parents=True, exist_ok=True)
    errors = asyncio.run(synth(todo)) if todo else []
    files = sorted(f for f in OUT.glob("*.mp3") if re.fullmatch(r"[0-9a-f]{8}", f.stem))
    (OUT / "manifest.json").write_text(
        json.dumps({"voice": VOICE, "clips": [f.stem for f in files]}, separators=(",", ":")), encoding="utf-8")
    print(f"[TTS] {len(files)} mp3, {sum(f.stat().st_size for f in files) / 1e6:.1f} MB | lỗi {len(errors)}")
    for e in errors[:10]:
        print("  LOI", e)
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
