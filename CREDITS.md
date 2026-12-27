# Credits & Licenses — asset-engine visual ad (English edition, 100s, agent POV + score/SFX)

This 1:40 (100s), 1080p English edition of the asset-engine visual ad reuses the original production's score/SFX, 3D library scene, and real `asset-engine` receipts, with English on-screen copy (`src_en`, `web_src_en`) and an English keyframe (`output/gothic_keyframe_en.png`). It uses:
- original 3D scene code (`src_en/library3d.js`, Three.js r160, MIT), original HTML/CSS/JS motion graphics and English on-screen copy;
- original synthesized music and sound effects generated from scratch by `tools/make_audio.py` (no external audio samples);
- real `asset-engine` CLI runs recorded on 2026-12-26 for the original production (search, checkout, import, stats, search-after-import); raw receipts and verbatim stdout are in `build/engine_demo/`;
- real, public-domain / openly licensed library images, listed below.

## Images used in the film

All images are held locally in `assets/library/` (friendly copies) and in the checkout receipts checked out by `asset-engine` (`assets/library/CREDITS.md` and `build/engine_demo/checkout/CREDITS.md`). Full source notes for images that originated in the earlier six-episode project are in `/Users/dino/Documents/Animation视频/大学起源/CREDITS.md`.

| In-film file | Subject | Author / source | License | Used in |
|---|---|---|---|---|
| `caxton.jpg` (`65_daniel-maclise-caxton-showing-the-first-specimen-of-his.jpg`) | Daniel Maclise, *Caxton Showing the First Specimen of His Printing…* (1854) | Daniel Maclise / Wikimedia Commons | **PD** | 3D floating card; agent candidate grid; focused match #93; checkout rail; build layer 1; keyframe composite |
| `seal_universitas.png` | Seal of the University of Paris (1292), round cut-out | Wikimedia Commons `File:Seal of University of Paris.jpg` | **PD** | 3D floating card; 3D end-of-aisle seal; keyframe composite layer 3 |
| `book_hours.jpg` | Book of Hours leaf, Mass of St Gregory | Christie's / Wikimedia Commons (engine #35) | **PD** | 3D floating card; candidate tile #116 |
| `paris_doctors.jpg` (`26_meeting-of-doctors-at-the-university-of-paris-jpg.jpg`) | Étienne Colaud, *Meeting of doctors at the University of Paris* | Étienne Colaud / Wikimedia Commons | **PD** | 3D floating card; candidate tile #54; checkout rail; keyframe composite inset |
| `lecture.jpg` | Laurentius de Voltolina, university lecture miniature | Wikimedia Commons `File:Laurentius de Voltolina 001.jpg` | **PD** | 3D floating card |
| `bulla.jpg` (`34_papal-bulla-of-pope-innocent-iv-findid-757135-jpg.jpg`) | Papal bulla of Pope Innocent IV (13th c.) | Suffolk County Council, Andrew Brown / Wikimedia Commons | **CC BY 2.0** | 3D floating card; candidate tile #62 |
| `decretum.jpg` | *Decretum Gratiani* affinity-tree miniature (Fitzwilliam MS 262, 13th c.) | Wikimedia Commons | **PD** | 3D floating card |
| `rose_window.jpg` | *An Introduction to the Study of Gothic Architecture* (1861), plate | Internet Archive Book Images / Wikimedia Commons | **PD** | 3D floating card |
| `01_gothic-architecture-in-france-england-and-italy-1915-147.jpg` | Gothic architecture plate (1915) | Internet Archive Book Images / Wikimedia Commons | **PD** | candidate tile #30; checkout rail; keyframe composite |
| `04_an-introduction-to-the-study-of-gothic-architecture-1861.jpg` | Gothic architecture plate (1861) | Internet Archive Book Images / Wikimedia Commons | **PD** | candidate tile #33 |
| `32_entrevue-de-saint-louis-roi-de-france-et-du-pape-innocen.jpg` | Louis-Jean-François Lagrenée, *Entrevue de Saint Louis et du pape Innocent IV* | Louis-Jean-François Lagrenée / Wikimedia Commons | **PD** | candidate tile #60 |
| `37_45-francesco-dandolo-supplica-clemente-v-di-levare-la-sc.jpg` | Gatteri & Zanotto, *Francesco Dandolo supplica Clemente V* | Giuseppe Lorenzo Gatteri and Francesco Zanotto / Wikimedia Commons | **PD** | candidate tile #65 |
| `38_friedrich-hottenroth-excomunication-of-friedrich-ii-by-i.jpg` | Friedrich Hottenroth, *Excommunication of Friedrich II* | Friedrich Hottenroth / Wikimedia Commons | **PD** | candidate tile #66 |
| `36_francisco-rizi-auto-de-fe-jpg.jpg` | Francisco Rizi, *Auto de fe* | Francisco Rizi / Wikimedia Commons | **PD** | candidate tile #64 |
| `88_book-of-hours-decorated-initial-d-with-a-m-monogram-walt.jpg` | Book of Hours decorated initial D | Walters Art Museum Illuminated Manuscripts / Wikimedia Commons | **CC0** | candidate tile #116 |
| `30_bruni1-jpg.jpg` | Leonardo Bruni portrait | Wikimedia Commons `File:Bruni1.jpg` | **PD** | candidate tile #58 |
| `55_barnimi-siegel-jpg.jpg` | Barnim I seal (drawing by Karl Theodor Pyl) | Wikimedia Commons `File:BarnimI.Siegel.JPG` | **PD** | candidate tile #83 |

The CC BY 2.0 bulla image is attributed above and a source/credit note is burned into the closing slate (`IMAGES · WIKIMEDIA COMMONS · PD / CC0 / CC BY 2.0`).

## Original generated output asset

| File | Description | License | Provenance |
|---|---|---|---|
| `output/gothic_keyframe_en.png` | 1600×900 English composite keyframe “GOTHIC UNIVERSITAS” built for this edition from #93, #54, #30 and the 1292 seal | **CC0 / public-domain components + original design** | Generated by `tools/make_keyframe.py --lang en`; the original CN edition's import receipt is retained in `build/engine_demo/import_report.json` |

## Fonts

| Font | Source | License |
|---|---|---|
| JetBrains Mono | JetBrains | SIL Open Font License 1.1 |
| Space Grotesk | Florian Karsten | SIL Open Font License 1.1 |

## Code / libraries

- Three.js r160 (`src_en/vendor/three.module.min.js`, `src_en/vendor/jsm/…`) — MIT.
- Playwright (rendering only) — Apache-2.0.
- ffmpeg (encoding) — LGPL/GPL per build.
- All scene code, 3D library corridor, HUD, English copy and timeline: original for this ad (English localization in `src_en`).

## Audio

Original score and sound effects, composed and synthesized from scratch for this ad by `tools/make_audio.py` (`build/audio/asset_engine_score.wav`). No narration, no external samples, no third-party recordings. Sound effects are synthesized in the same script and synced to on-screen events: typing clicks, agent reply chimes, command ticks, search scan and lock, build layer notes, import/count ticks, search hit, flywheel pings, and brand impact/chime. Mastered to −15.5 LUFS / LRA 3.1 LU / −1.4 dBFS true peak; license: original production (free to use with the ad).

## Asset-engine outputs shown (verified 2026-12-26)

- Real library stats: `assets=32476`, `locations=62973`, `bytes=6572318343`, `tags=3525`, `works=190`, `relations=16625`, `fts_rows=32476`; curated coverage `56.6%`.
- Real search runs used in the command feed: `ae search --hero --curated --publishable --query "gothic" --limit 5` → IDs 30, 31, 33, 141, 142; `ae search --media --publishable --query "Caxton" --limit 3` → ID 93, score `-48.0004…`.
- Real checkout receipt `build/engine_demo/checkout.json`: `ae checkout 93 54 30 --to … --credits … --link copy` → `checkout: 3`, `errors: []`, credits table written.
- Real import run (original CN edition, temporary copy of `assets.db` with root `ad_demo`): `ae import output/gothic_keyframe.png --root ad_demo --to studies/gothic --license PD --credit "Asset-engine ad / original composite from #93, #54" --tag "style:gothic,project:agent-demo,scene:keyframe" --report … --link copy` → `imported: 1`, `asset_id: 32477`, sha256 `988c643be3a2ecfc43d64af5f8e6eb2d47110841a7143ed33e6e7b3403b9175f`.
- Real stats before/after (saved in `build/engine_demo/stats_before_import.txt` / `stats_after_import.txt`): assets `32476 → 32477`, locations `62973 → 62974`, tags `3525 → 3526`.
- Real post-import search (`build/engine_demo/search_after_import.txt`): `ae search --query "gothic_keyframe" --limit 3` → `32477 image gothic_keyframe.png … -25.00029…`.
- The 12-tile candidate grid uses real engine assets #93, #62, #54, #60, #65, #66, #64, #116, #30, #33, #58, #83 (checked out with `--link copy`; receipt `assets/library/CREDITS.md`).
