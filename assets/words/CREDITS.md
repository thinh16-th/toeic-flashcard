# G03-word-icons — nguồn & giấy phép

| Nguồn | Dùng cho | Giấy phép | Ghi công |
|---|---|---|---|
| Lô 1–2 (agy2 sinh, Claude review) | 160 PNG gốc (`manifest` src `lot*.jpg`) | của dự án | — |
| [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (bản Flat, qua `@iconify-json/fluent-emoji-flat`) | PNG tĩnh `src: fluent-emoji-flat:<tên>` | MIT | giữ file này khi phân phối |
| [Google Noto Emoji](https://github.com/googlefonts/noto-emoji) (qua `@iconify-json/noto`) | PNG tĩnh `src: noto:<tên>` (khi Fluent thiếu) | Apache-2.0 | giữ file này |
| [Google Noto Animated Emoji](https://googlefonts.github.io/noto-emoji-animation/) | `_anim/<slug>.lottie.json` + `.webp` (+ `.gif` nếu build `--gif`) | **CC BY 4.0** | BẮT BUỘC ghi "Animated emoji: Google Noto Emoji, CC BY 4.0" ở trang credits/about của app dùng nó |

PNG từ Fluent/Noto đã được xử lý lại (căn ô 256, vật thể ~75 %, thêm viền sticker đậm cùng tông) cho đồng bộ với lô 1–2.
Build lại: `python Visualize/_engine/word_icons_oss.py build [--gif]` (map từ → emoji ở `oss_map.json`; `fit: near` = hình gần nghĩa, `_skip` = chưa có emoji đúng nghĩa → để agy sinh).

Theme `concept` (9 icon nhóm cho từ trừu tượng, `concepts.json`): Fluent Emoji Flat, MIT — như dòng Fluent ở trên.
