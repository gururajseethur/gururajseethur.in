# Animation breakdown

How each part of the two reference videos was analysed and rebuilt, and what was native vs. what would benefit from an exported After Effects asset.

Reference files analysed frame by frame (2 fps contact sheets plus full-resolution stills):

| File | Duration | Format |
|---|---|---|
| Main Intro when the main page enters.mp4 | 25.15 s | 7680 × 4320, 23.976 fps, silent audio track |
| My cybersecurity intro.mp4 | 18.875 s | 1920 × 1080, 24 fps, no audio |

The main intro's audio track is silent (−91 dB). So no sound was added, and no sound toggle is shown. The architecture still has room for one (see README).

---

## Main intro (25.15 s) — 100 % native

| Time (s) | Reference | Web rebuild | Technique |
|---|---|---|---|
| 0.00–5.75 | Cyan chamfered terminal, `TERMINAL // ROOT@CORE`, changing PID, 8 typed lines, `OK`/`ACTIVE`, magenta `100%`, progress bar 0→100 % | Same text, timings and progress keyframes read off the frames | Real DOM text + SVG frame (`scenes/mainIntro/terminal.js`). Fully editable, readable on phones |
| 5.75–6.20 | Terminal powers off | Controlled flicker + CRT collapse | CSS transform driven by the clock |
| 6.40–8.40 | Silver beads stream in as four spiral arms forming an "X" | Same | Canvas 2D sprites, deterministic paths |
| 8.20–11.0 | Beads burst outward from a bright core onto the logo; cyan wireframe draws on | Beads fly to positions **sampled from the approved logo's alpha and colour**; wireframe is built from the logo's own alpha edges | Canvas + CSS 3D. Particles are projected with the same maths as the CSS transform, so beads, wireframe and solid logo stay locked together |
| 11.2–13.0 | Solid metallic logo replaces the beads | Diagonal wipe reveals the real PNG; beads fade exactly where the wipe passes | CSS mask |
| 13.0–15.6 | Light sweep across the metal | Masked sheen | CSS gradient masked by the logo |
| 6.4–14.3 | Close, tilted camera that pulls back | Slow drift, then a decisive pull-back | CSS `perspective()` + rotations |
| 15.0–16.6 | Logo settles to its final size | Same | Same transform |
| 16.1–18.9 | Portrait assembles bottom-to-top out of streaking particles | Real portrait layer revealed by a moving mask; dust particles carrying the portrait's own pixel colours land exactly as the mask passes | CSS mask + canvas |
| 18.9–25.15 | Final composition: logo behind portrait, smoky streaks, stars | Measured from the last frame and kept as the **live homepage** | `config/portrait.js → composition.landscape` |

**Composition measured from the final frame (1920 × 1080 design frame):** logo box x 417, y 71, width 1118. Portrait box x 571, y 105, width 754.

## Eye transformation (new): 100 % native

Both irises are vector drawings (`scenes/home/eyeArt.js`). They are clipped to the real eyelid opening and to the iris circle, then shaded with an upper-lid shadow and a limbal ring. The same function draws the small in-face eyes and the full-screen "portal" during the zoom, so the iris stays sharp at any size.

**Calibrated eye centres** (measured at 4× on the WebP; your estimates were 44.6/24.9 and 60.0/25.5):

| Eye | x | y | iris radius |
|---|---|---|---|
| Creative (viewer-left) | 44.72 % | 24.85 % | 27 px (1.243 % of width) |
| Cyber (viewer-right) | 60.21 % | 25.33 % | 27 px |

## Cybersecurity intro (≈18.9 s): native recreation with documented differences

| Time (s) | Reference | Web rebuild |
|---|---|---|
| 0.0–0.7 | — | Starts inside the cyber iris (continues the eye zoom) |
| 0.0–3.6 | Blue holographic point cloud (profile head + hand), HUD rings, connector, glowing orb, fly into the orb | Point cloud made from **your own portrait** with a bloom pass, HUD rings, connector line, orb, chromatic flicker, fly-through flash |
| 3.6–4.0 | Dark blue breath | Same |
| 4.0–6.8 | Wireframe "team" silhouettes, labels, light beams, data panels, red target circle with timecode | Wireframe silhouette of **your portrait**, scan-bar fill, echo passes, labels, beams, red target circle with live timecode |
| 6.7–9.2 | Glitch collage, blue grid figure, `GURURAJ` white hatched plate, red surname plate | Same layout. The blue grid figure is your portrait. Collage tiles are procedural |
| 9.1–12.1 | Red/cyan energy vortex collapsing to the centre | Canvas tendrils + coloured smoke lobes + converging core |
| 12.1–12.5 | Over-exposed oversized logo flash | Same, using the approved logo |
| 12.4–15.0 | Logo resolves out of white smoke and blue dotted particles | Smoke puffs + blue dots emitted from the logo's own shape |
| 15.0–18.9 | Logo resting on a navy dot grid with top-right blue light | Same. The logo then **flies into the dashboard header**, and the dot grid is the dashboard's background |

### Revision 2: exported layers now in use
| Shot | Source | Layering |
|---|---|---|
| Hologram (0–3.65 s) | `assets/cyber/hologram.*` | full frame (native fallback kept) |
| Energy vortex (9.0–12.3 s) | `assets/cyber/vortex.*` | screen blend over the native background |
| Flash + smoke logo reveal (12.0–15.3 s) | `assets/cyber/logo-smoke.*` | screen blend; native logo takes over at 15.0 s at the measured rect (x 670, y 256, w 580 @1080p) |
| Glitch collage plates | `assets/cyber/collage-*.webp` | drawn under native name plates |

All of these were cut from the rendered reference video (interim). See CHANGES.md → limitations.

### Where native rebuild differs from the reference (documented exceptions)

1. **Stock footage in the reference** (the profile head and hand, the four "team member" bodies, skull, X-ray and map plates) came from an After Effects template. I did not copy it. I used your portrait (point cloud, silhouette, blue grid figure) and procedural textures instead. Effect labels read `SCAN 01 · FACE` and so on, rather than "TEAM MEMBER". This keeps the site free of licensed stock and of made-up team claims.
2. **Volumetric smoke** (energy vortex, logo resolve) is approximated with gradients. If you want it identical, export these from AE as transparent sequences and drop them into `src/assets/cyber/`:
   - `energy_vortex` 9.1–12.1 s, WebM (VP9 + alpha) or PNG sequence at 1280 px
   - `logo_smoke_burst` 12.4–15.0 s, same format
   Then draw them inside `drawEnergy` and `drawLogoResolve` (`scenes/cyberIntro/segments.js`). Everything else stays as is.
3. **Surname spelling:** the reference shows "SEETHURU"; the brief and domain use "Seethur". The site uses **SEETHUR**. Change it in `config/cyberIntro.js` if needed.
4. **Hologram density:** the reference point cloud is denser and more volumetric. It is tunable via `tier.logo × 2.2` in `cyberIntro/index.js`.

### Asset-quality notes

* **Logo:** the approved PNG is 947 × 788. It is crisp at the homepage size on 1080p screens. On 1440p/4K, and in the oversized flash shots, it is upscaled. **Recommended:** export a 2400 px (or SVG) version and replace `src/assets/logo/gs-logo.png`. No code changes are needed.
* **Portrait:** 2172 × 2896 WebP, served at 960/1440/2172 widths depending on the device. During the deepest part of the eye zoom the photo softens, by design: the vector iris takes over at that point. `0B3A9774.psd` (14564 × 8192) holds a higher-resolution portrait that could feed an optional "eye detail" layer. It was not used, because its right eye has been graded grey-blue and would not match the WebP.
