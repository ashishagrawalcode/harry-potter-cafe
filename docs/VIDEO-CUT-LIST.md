# Video Cut List — `harry-potter-cafe`

> **Status:** `CIN-001` timestamps visually verified from `assets-source/references/contact-sheets/CIN-001-entrance-sheet-01.jpg`. `CIN-002` through `CIN-006` contact sheets are generated and ready for visual confirmation.

## `CIN-001-entrance.mp4` (Visually Verified — Priority 1: Hero & Gateway)

| Asset ID | Source | Start | End | Duration | Output Filename | Website Usage | Audio | Loopable | Transition | Quality |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :---: | :---: | :---: | :--- |
| `VID-ENT-01` | `CIN-001-entrance.mp4` | `00:00:00` | `00:00:05` | 5s | `entrance/gateway-opening.mp4` | Scene 01 — First-visit skippable gateway | Strip (`-an`) | No | Yes (door reveal) | High — crisp dark Gothic doors, golden light |
| `VID-ENT-02` | `CIN-001-entrance.mp4` | `00:00:05` | `00:00:11` | 6s | `entrance/great-hall-arrival.mp4` | Scene 02 — Great Hall reference / fallback | Strip (`-an`) | No | No | High — floating candles & Gothic arches |
| `VID-ENT-03` | `CIN-001-entrance.mp4` | `00:00:11` | `00:00:17` | 6s | `entrance/signature-brew.mp4` | Hero beverage reference & fallback | Strip (`-an`) | No | No | High — glowing amber Butterbeer & foam |
| `VID-ENT-04` | `CIN-001-entrance.mp4` | `00:00:17` | `00:00:22` | 5s | `food/feast-intro.mp4` | Scene 04 — Feast intro | Strip (`-an`) | No | No | High — burger, pastries, chocolate cake |
| `VID-ENT-05` | `CIN-001-entrance.mp4` | `00:00:22` | `00:00:25` | 3s | `transitions/golden-mist.mp4` | Scene transition overlay | Strip (`-an`) | No | Yes | Good — golden smoke/particles |

## Next Steps (Phase F1-B)
1. Visually confirm `CIN-002` through `CIN-006` contact sheets in `assets-source/references/contact-sheets/`.
2. Run `scripts/media/extract.ps1` to extract approved clips into `apps/web/public/assets/videos/` (H.264 `yuv420p`, `+faststart`, `-an` for autoplay clips) + WebP posters + `docs/asset-manifest.json`.
