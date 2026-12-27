# asset-engine — 100-second visual ad (English web edition)

**Live:** https://cooper-atelier.github.io/asset-engine-ad-web-en/

This repository is the GitHub Pages deployment of `site_en/`, built by `tools/build_site_en.py` from the English edition source:

- **Source + 1080p MP4:** https://github.com/cooper-atelier/asset-engine-ad-source-en
- **Full 1080p film (Release):** https://github.com/cooper-atelier/asset-engine-ad-source-en/releases/tag/v1.0-en
- **Chinese edition:** https://cooper-atelier.github.io/asset-engine-ad-web-cn/
- **Product:** https://github.com/cooper-atelier/asset-engine

## What is served here

48 files, 18.38 MB:

- `index.html` + `player.js/css` — responsive player shell. On desktop it defaults to **live** mode: `ad.html` runs the deterministic 100s Three.js / WebGL + Canvas + CSS film in real time, driven through `postMessage('film-seek')` at 30 fps with the AAC score as clock and sound.
- Mobile, no WebGL2, save-data or `?mode=video` automatically uses the **720p MP4 fallback** (`assets/asset-engine_ad_720p.mp4`, 1280×720, H.264 + AAC, faststart) with the same controls. Desktop WebGL failure or the 15s watchdog also switches to video.
- Controls: play / pause, scrub, mute, fullscreen, replay; Space / K toggle, M mute, F fullscreen, ← / → ±5 s, Home / End jump; clicking the screen toggles playback.
- Subset fonts (JetBrains Mono + Space Grotesk, WOFF2), 18 compressed library images, English keyframe WebP, AAC score, hero and poster images.
- Licenses: `CREDITS.md`, `assets/fonts/OFL.txt`, `assets/library/CREDITS.md`.

## QA

- Film: 100.000 s, 1920×1080, 30 fps, H.264 High + AAC 48 kHz; −15.5 LUFS / LRA 3.1 LU / −1.4 dBFS true peak; 0 black frames, 0 freezes.
- Desktop live mode: play, pause, seek (transport and film HUD stay in sync), ended state, replay, mute, keyboard shortcuts; 0 console errors, 0 failed requests.
- Mobile video mode: 1280×720 fallback loaded, play, seek, ended state; no horizontal overflow; 0 console errors, 0 failed requests.
- GitHub Pages: branch `main`, root `/`, HTTPS enforced.
