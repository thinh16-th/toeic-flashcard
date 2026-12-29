#!/usr/bin/env python3
"""
draw_p1.py — vẽ 12 tranh Part 1 (SVG phẳng, tự thiết kế) → assets/practice/p1/01.svg … 12.svg.

Chạy:
    python practice_src/draw_p1.py
    python practice_src/draw_p1.py --dry-run
"""
from __future__ import annotations

import argparse
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "assets" / "practice" / "p1"
INK = "#2F3E66"


def rect(x, y, w, h, c, r=0, extra=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {extra}/>'


def circ(x, y, r, c, extra=""):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" {extra}/>'


def line(pts, c, w):
    p = " ".join(f"{x},{y}" for x, y in pts)
    return f'<polyline points="{p}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'


def path(d, c, extra=""):
    return f'<path d="{d}" fill="{c}" {extra}/>'


def person(x, y, shirt, pants, skin, hair, arms, legs, long_hair=False, face=1):
    """Người: (x, y) = cổ. arms / legs: danh sách đường gấp khúc tính từ (x, y). face = 1 nhìn phải, -1 nhìn trái."""
    s = ""
    if long_hair:
        s += rect(x - 25 - 5 * face, y - 52, 48, 66, hair, 20)
    for leg in legs:
        pts = [(x + a, y + b) for a, b in leg]
        s += line(pts, pants, 24)
        fx, fy = pts[-1]
        s += line([(fx, fy + 6), (fx + 16 * face, fy + 6)], INK, 13)
    s += rect(x - 26, y + 6, 52, 104, shirt, 20)
    s += rect(x - 8, y - 10, 16, 24, skin)
    s += circ(x + 2 * face, y - 30, 25, skin)
    s += path(f"M{x - 27} {y - 30} a27 27 0 0 1 54 0 q-14 -14 -27 -12 q-16 0 -27 12z", hair)
    for arm in arms:
        pts = [(x + a, y + b) for a, b in arm]
        s += line(pts, shirt, 19) + circ(*pts[-1], 10, skin)
    return s


def plant(x, y, pot="#D9734E", leaf="#3E9B6E", s=1.0):
    g = "".join(path(f"M0 0 q{dx} -30 {dx * 2} -{h} q-{abs(dx)} 14 -{dx * 2} {h}z", leaf) for dx, h in ((-14, 52), (14, 56), (-5, 70), (6, 66)))
    return f'<g transform="translate({x} {y}) scale({s})">{g}{path("M-22 0 h44 l-6 38 h-32z", pot)}</g>'


def box(x, y, w, h, c="#D8A766"):
    return rect(x, y, w, h, c, 3) + rect(x + w / 2 - 6, y, 12, h, "#BF8B4B") + rect(x + 8, y + h - 18, 20, 9, "#F6E7CE")


def bike(x, y, c):
    s = "".join(circ(x + dx, y, 42, "none", f'stroke="{INK}" stroke-width="6"') + circ(x + dx, y, 5, INK) for dx in (0, 118))
    s += line([(x, y), (x + 40, y - 58), (x + 98, y - 58), (x + 54, y), (x, y)], c, 7) + line([(x + 54, y), (x + 34, y - 76)], c, 7)
    return s + line([(x + 118, y), (x + 94, y - 82), (x + 112, y - 90)], c, 7) + line([(x + 20, y - 78), (x + 48, y - 78)], INK, 10)


def boat(x, y, c, w=190):
    return path(f"M{x} {y} h{w} l-26 44 h-{w - 52}z", c) + rect(x + 46, y - 34, 74, 34, "#FFFDF6", 5) + rect(x + 56, y - 26, 22, 16, "#9CCBE8", 3) + rect(x + 88, y - 26, 22, 16, "#9CCBE8", 3)


def chair(x, y, c, flip=1):
    return line([(x, y - 92), (x + 6 * flip, y), (x + 58 * flip, y)], c, 9) + line([(x + 6 * flip, y), (x, y + 62)], c, 8) + line([(x + 54 * flip, y), (x + 60 * flip, y + 62)], c, 8)


def scenes() -> list[str]:
    out = []
    # 1. người phụ nữ tưới cây trên kệ
    s = rect(0, 0, 800, 520, "#FBEFD9") + rect(0, 420, 800, 100, "#E3C49B") + rect(70, 60, 190, 200, "#BFE0F2", 6, 'stroke="#fff" stroke-width="12"') + rect(161, 60, 8, 200, "#fff")
    s += rect(470, 300, 270, 14, "#9A6B43") + rect(484, 314, 12, 106, "#9A6B43") + rect(714, 314, 12, 106, "#9A6B43")
    s += plant(520, 262) + plant(605, 262, "#4E8FC7") + plant(690, 262, "#E0A83A")
    s += person(350, 190, "#E8705A", "#3F5A8A", "#E9B58F", "#5A3A2A", [[(12, 26), (38, 62), (78, 40)]], [[(-10, 110), (-12, 226)], [(12, 110), (14, 226)]], True)
    s += rect(420, 212, 44, 40, "#3CA7A0", 6) + line([(462, 230), (500, 200)], "#3CA7A0", 9) + "".join(line([(506 + i * 7, 206 + i * 3), (510 + i * 7, 224 + i * 3)], "#4EA8F5", 3) for i in range(3))
    out.append(s)
    # 2. người đàn ông đẩy xe chở thùng trong kho
    s = rect(0, 0, 800, 520, "#E6EBF2") + rect(0, 430, 800, 90, "#B9C2CF")
    for yy in (110, 220):
        s += rect(40, yy, 720, 12, "#6C7C99")
    s += "".join(box(70 + i * 120, 50, 84, 60) for i in range(6)) + "".join(box(130 + i * 200, 156, 100, 64, "#CFA06A") for i in range(3))
    s += line([(362, 262), (380, 402), (650, 402)], INK, 10) + circ(420, 430, 20, INK) + circ(610, 430, 20, INK)
    s += box(400, 310, 110, 88) + box(520, 326, 110, 72) + box(440, 240, 120, 70)
    s += person(270, 210, "#4C9F70", "#5C6478", "#C98F66", "#2B2B33", [[(10, 28), (44, 64), (92, 56)]], [[(-8, 108), (-46, 206)], [(10, 108), (34, 160), (30, 212)]])
    out.append(s)
    # 3. xe đạp đậu dọc hàng rào
    s = rect(0, 0, 800, 520, "#CDE9F5") + rect(0, 380, 800, 140, "#D6D2C8") + path("M0 260 q200 -90 400 -10 t400 -20 v150 h-800z", "#8CC48A")
    s += "".join(rect(20 + i * 64, 220, 18, 170, "#FFFDF6", 6) for i in range(12)) + rect(0, 256, 800, 14, "#FFFDF6") + rect(0, 330, 800, 14, "#FFFDF6")
    s += bike(80, 390, "#E8705A") + bike(320, 390, "#3CA7A0") + bike(560, 390, "#E0A83A")
    out.append(s)
    # 4. hai người ngồi đối diện ở bàn
    s = rect(0, 0, 800, 520, "#EDE7F6") + rect(0, 430, 800, 90, "#C9BBDD") + rect(290, 50, 220, 130, "#fff", 6, 'stroke="#8B7BB0" stroke-width="6"') + line([(320, 150), (370, 110), (420, 130), (480, 80)], "#8C6CF2", 6)
    s += chair(168, 356, "#6C7C99") + chair(632, 356, "#6C7C99", -1)
    s += person(215, 232, "#4EA8F5", "#3F4A66", "#E9B58F", "#7A4A2A", [[(10, 30), (40, 70), (88, 66)]], [[(-2, 112), (62, 116), (62, 200)]])
    s += person(585, 232, "#E0A83A", "#4A3F5E", "#A86F4B", "#1F1F27", [[(-10, 30), (-40, 70), (-80, 66)]], [[(2, 112), (-62, 116), (-62, 200)]], True, -1)
    s += rect(260, 306, 280, 14, "#9A6B43", 4) + rect(394, 320, 14, 116, "#9A6B43") + path("M322 304 l-14 -58 h70 l10 58z", "#5C6478") + rect(440, 278, 24, 28, "#fff", 4)
    out.append(s)
    # 5. thuyền buộc ở bến
    s = rect(0, 0, 800, 520, "#FFE3C8") + circ(640, 110, 46, "#FFC93C") + path("M0 230 l140 -90 l150 80 l130 -60 l180 70 h200 v40 h-800z", "#9DB7C9") + rect(0, 250, 800, 270, "#5FA9C9")
    s += "".join(line([(x, y), (x + 60, y)], "#8CC8E0", 5) for x, y in ((40, 300), (620, 290), (300, 290), (60, 480), (380, 490), (660, 470)))
    s += boat(70, 330, "#E8705A") + boat(310, 330, "#2F3E66") + boat(550, 330, "#3CA7A0")
    s += rect(0, 408, 800, 34, "#A87548") + "".join(rect(i * 80, 408, 4, 34, "#8A5C36") for i in range(10)) + "".join(rect(x, 390, 16, 90, "#7A5030", 4) for x in (40, 280, 520, 750))
    s += "".join(line([(a, 396), (b, 352)], "#FFF6E6", 4) for a, b in ((48, 84), (288, 326), (528, 566)))
    out.append(s)
    # 6. người trên thang sơn tường
    s = rect(0, 0, 800, 520, "#F7D9A8") + path("M430 0 h370 v430 h-410 q30 -120 10 -210 q40 -90 30 -220z", "#5DB5A4") + rect(0, 430, 800, 90, "#C8B79C")
    s += line([(250, 430), (330, 120)], "#8A6A4A", 11) + line([(350, 430), (330, 120)], "#8A6A4A", 11) + "".join(line([(250 + i * 17, 372 - i * 62), (346 - i * 4, 372 - i * 62)], "#8A6A4A", 8) for i in range(4))
    s += person(320, 118, "#FFFDF6", "#4E6FA8", "#C98F66", "#3A2A20", [[(12, 28), (52, 34), (92, -8)], [(-6, 30), (6, 76), (20, 92)]], [[(-10, 108), (-22, 170), (-20, 190)], [(12, 108), (18, 188)]])
    s += line([(410, 112), (430, 84)], INK, 7) + rect(414, 50, 62, 30, "#3E9B8B", 8) + rect(520, 380, 64, 54, "#DCE3EC", 5) + rect(526, 380, 52, 12, "#5DB5A4")
    out.append(s)
    # 7. bàn ghế trống dưới ô, ngoài trời
    s = rect(0, 0, 800, 520, "#CDE9F5") + path("M0 300 q160 -60 330 -10 t470 -20 v250 h-800z", "#9BCB8B") + rect(0, 400, 800, 120, "#E8DCC6")
    s += circ(110, 210, 62, "#5FAE74") + rect(102, 250, 16, 130, "#8A5C36") + circ(710, 200, 70, "#5FAE74") + rect(702, 250, 16, 130, "#8A5C36")
    s += rect(396, 110, 10, 330, "#8A6A4A") + path("M210 170 q190 -150 382 0z", "#E8705A") + path("M338 170 q60 -140 126 0z", "#FFF6E6") + rect(280, 330, 242, 14, "#FFFDF6", 5)
    s += chair(205, 366, "#3F5A8A") + chair(597, 366, "#3F5A8A", -1) + line([(300, 344), (290, 440)], "#C9C2B4", 7) + line([(502, 344), (512, 440)], "#C9C2B4", 7)
    out.append(s)
    # 8. người đàn ông đọc sách cạnh kệ sách
    s = rect(0, 0, 800, 520, "#F3E9DC") + rect(0, 430, 800, 90, "#B98F68") + rect(420, 50, 330, 380, "#8A5C36", 6)
    cols = ["#E8705A", "#4EA8F5", "#E0A83A", "#3CA7A0", "#8C6CF2", "#FFF6E6"]
    for r in range(3):
        s += rect(434, 64 + r * 122, 302, 108, "#5E3C22")
        x = 442
        for k in range(13 if r != 1 else 9):
            h = 72 + (k * 7 + r * 11) % 28
            s += rect(x, 172 + r * 122 - h, 18, h, cols[(k + r) % 6], 2)
            x += 22
    s += person(270, 190, "#6B8E5A", "#4A4F63", "#E9B58F", "#C9C4BC", [[(10, 30), (24, 78), (66, 62)], [(-10, 32), (10, 84), (60, 72)]], [[(-10, 110), (-12, 226)], [(12, 110), (14, 226)]])
    s += path("M318 246 q18 -10 34 -2 q16 -8 34 2 v-40 q-18 -10 -34 -2 q-16 -8 -34 2z", "#FFFDF6", f'stroke="{INK}" stroke-width="4" stroke-linejoin="round"') + line([(352, 206), (352, 244)], INK, 3)
    s += circ(261, 162, 8, "none", f'stroke="{INK}" stroke-width="3"') + circ(282, 162, 8, "none", f'stroke="{INK}" stroke-width="3"')
    out.append(s)
    # 9. đầu bếp khuấy nồi
    s = rect(0, 0, 800, 520, "#E4F1EC") + rect(0, 430, 800, 90, "#B7CFC5") + rect(430, 60, 290, 110, "#F7E3BF", 6) + rect(572, 60, 6, 110, "#D9B981") + circ(556, 118, 6, INK) + circ(594, 118, 6, INK)
    s += rect(400, 300, 340, 132, "#5C6478", 6) + rect(388, 288, 364, 16, INK, 4) + rect(430, 330, 130, 80, "#2B3145", 6) + "".join(circ(610 + i * 40, 330, 9, "#FFF6E6") for i in range(3))
    s += rect(438, 226, 120, 62, "#E8705A", 8) + line([(430, 244), (438, 244)], INK, 10) + line([(558, 244), (570, 244)], INK, 10) + "".join(path(f"M{466 + i * 30} 208 q-10 -16 0 -30 q10 -14 0 -28", "none", 'stroke="#fff" stroke-width="5" stroke-linecap="round"') for i in range(3))
    s += person(320, 190, "#FFFDF6", "#3F4A66", "#C98F66", "#2B2B33", [[(10, 30), (46, 66), (112, 8)]], [[(-10, 110), (-12, 226)], [(12, 110), (14, 226)]], True)
    s += line([(432, 196), (470, 244)], "#9A6B43", 8) + rect(294, 118, 58, 22, "#fff", 6, 'stroke="#C9D3E0" stroke-width="3"') + circ(306, 112, 17, "#fff") + circ(324, 104, 19, "#fff") + circ(342, 112, 17, "#fff")
    out.append(s)
    # 10. hai người khiêng ghế sofa
    s = rect(0, 0, 800, 520, "#FBE6DF") + rect(0, 430, 800, 90, "#D9B8A8") + rect(560, 70, 130, 150, "#BFE0F2", 6, 'stroke="#fff" stroke-width="10"')
    s += rect(250, 246, 300, 72, "#4E8FC7", 18) + rect(236, 272, 44, 82, "#3E7DB4", 14) + rect(520, 272, 44, 82, "#3E7DB4", 14) + rect(270, 306, 260, 46, "#6BA8DB", 10) + rect(262, 352, 14, 18, INK) + rect(524, 352, 14, 18, INK)
    s += person(180, 210, "#E0A83A", "#4A4F63", "#E9B58F", "#7A4A2A", [[(10, 32), (30, 90), (66, 138)]], [[(-8, 108), (-30, 206)], [(10, 108), (34, 160), (22, 210)]])
    s += person(620, 210, "#4C9F70", "#3F5A8A", "#A86F4B", "#1F1F27", [[(-10, 32), (-30, 90), (-66, 138)]], [[(8, 108), (30, 206)], [(-10, 108), (-34, 160), (-22, 210)]], False, -1)
    out.append(s)
    # 11. tàu dừng ở sân ga vắng
    s = rect(0, 0, 800, 520, "#D8E9F3") + rect(0, 40, 800, 26, "#6C7C99") + "".join(rect(x, 66, 14, 324, "#8796B0") for x in (60, 740)) + rect(0, 330, 800, 60, "#7B7468") + rect(0, 316, 800, 10, "#5B554B")
    s += path("M0 130 h640 q90 0 120 100 v86 h-760z", "#3CA7A0") + rect(0, 250, 758, 16, "#FFC93C") + path("M652 152 q50 8 74 72 h-74z", "#BFE0F2")
    s += "".join(rect(20 + i * 160, 152, 84, 66, "#BFE0F2", 8) for i in range(4)) + "".join(rect(112 + i * 160, 150, 50, 160, "#2F8780", 4) + rect(136 + i * 160, 150, 3, 160, "#1F615C") for i in range(3)) + "".join(circ(x, 318, 15, INK) for x in (60, 200, 340, 480, 640))
    s += rect(0, 390, 800, 130, "#D9D2C5") + rect(0, 390, 800, 12, "#FFC93C") + rect(300, 440, 200, 14, "#9A6B43", 4) + rect(300, 412, 200, 12, "#9A6B43", 4) + "".join(rect(x, 412, 10, 74, INK) for x in (318, 472))
    out.append(s)
    # 12. người phụ nữ nghe điện thoại ở bàn làm việc
    s = rect(0, 0, 800, 520, "#E9E4F5") + rect(0, 430, 800, 90, "#BDB1D6") + rect(80, 60, 170, 130, "#fff", 6, 'stroke="#8B7BB0" stroke-width="6"') + "".join(rect(100 + i * 46, 82 + j * 46, 32, 30, c, 3) for i, j, c in ((0, 0, "#FFC93C"), (1, 0, "#FF6B6B"), (2, 0, "#4EA8F5"), (0, 1, "#3CCB9A"), (2, 1, "#FFC93C")))
    s += chair(282, 356, "#6C7C99") + person(330, 232, "#8C6CF2", "#3F4A66", "#E9B58F", "#3A2A20", [[(8, 30), (44, 68), (36, 4)], [(6, 34), (46, 78), (104, 66)]], [[(-2, 112), (72, 116), (72, 200)]], True)
    s += rect(357, 190, 13, 36, INK, 4) + rect(400, 306, 330, 14, "#9A6B43", 4) + rect(706, 320, 14, 112, "#9A6B43") + rect(450, 320, 14, 112, "#9A6B43")
    s += rect(446, 296, 80, 10, "#fff", 2, 'stroke="#B9C2CF" stroke-width="2"') + rect(566, 270, 30, 36, "#FF6B6B", 5) + line([(660, 304), (676, 240), (640, 206)], INK, 7) + path("M612 214 l22 -28 l24 22 l-16 26z", "#FFC93C") + rect(636, 298, 48, 8, INK, 4)
    out.append(s)
    return out


def main() -> None:
    """Chạy từ dòng lệnh."""
    ap = argparse.ArgumentParser(description="Vẽ tranh Part 1")
    ap.add_argument("--dry-run", action="store_true")
    if ap.parse_args().dry_run:
        print(f"[DRY-RUN] Sẽ ghi {len(scenes())} tranh vào: {OUT}")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    for i, s in enumerate(scenes(), 1):
        (OUT / f"{i:02d}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520">{s}</svg>', encoding="utf-8")
    print(f"[OUTPUT] {OUT}")


if __name__ == "__main__":
    main()
