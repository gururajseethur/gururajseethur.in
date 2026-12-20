# gururajseethur.in — cinematic interactive portfolio

The motion graphics play natively in the browser, turn into the live portrait, and let the visitor travel through either eye into one of two professional worlds.

Production is hosted on Netlify at [gururajseethur.in](https://gururajseethur.in/). Netlify builds the `portfolio/` directory on `main`.

---

## 1. Run it locally

Use Node.js 24 LTS or a Node version supported by Vite 8.

```bash
npm ci
npm run dev            # http://localhost:5173 (also on your phone via the LAN address shown)
npm run build          # production build → dist/
npm run preview -- --host 127.0.0.1  # preview production files locally
npm run build:single   # one self-contained HTML file → dist-single/index.html (for sharing previews)
```

Useful URL switches:

| URL | What it does |
|---|---|
| `/` | Normal first visit: full 25 s intro, then the eye transformation |
| `/?intro` | Force the full intro even if it was already seen this session |
| `/cybersecurity`, `/creative` | Open either portfolio directly |
| `/cybersecurity/aicp-soc-control-plane` | Example of a direct case study link |
| `/archive`, `/contact` | Search the archive or open the contact page |
| `/?calibrate` | Eye calibration mode (see §6) |
| `/?debug&t=14.5` | Freeze the main intro at 14.5 s (compare with the reference video) |
| `/?debug&ct=7.5` | Freeze the cyber intro at 7.5 s |
| `/?debug&home` | Open straight onto the live homepage |
| `/?debug&home&zoom=cyber:0.6` | Freeze the eye journey at 60 % |
| `/?layout=A` · `B` · `C` | Homepage layout previews (dev server only; a small switcher appears at the top) |
| `/?dev` | Show the layout switcher without changing the layout (dev server only) |
| `/?debug&quality=low` | Force an adaptive-quality level: `ultra`, `high`, `medium`, `low`, `minimum` |

Calibration, layout previews and debug controls require `npm run dev`.

## 2. Project structure

```
index.html                    page skeleton: layers, buttons, static fallback navigation
src/
  main.js                     wires the scenes together (the only "director")
  config/                     ← EVERYTHING you are likely to tweak lives here
    mainIntro.js              main intro timings (seconds), terminal lines, camera
    cyberIntro.js             cyber intro timings, name plates, scan labels
    portrait.js               eye coordinates, eyelid shapes, compositions, face-detail layer, layouts A/B/C
    interaction.js            scroll / swipe thresholds, hover easing, zoom camera
    particles.js              particle counts per device tier
    theme.js                  colours and fonts (mirrored in styles/tokens.css)
    site.js                   routes, intro-once-per-session, debug switches
  core/
    stateMachine.js           BOOT → … → HOME_IDLE → EYE_ZOOM → … → RETURN_HOME
    router.js                 real URLs, Back/Forward, hash fallback for file://
    layout.js                 turns the composition config into pixel boxes
    camera.js                 the eye-centred virtual camera
    assets.js                 image loading, device-sized portrait, failure fallbacks
    util.js                   maths, easing, seeded random
  scenes/
    background.js             smoke streaks, stars, warp streaks during the zoom
    mainIntro/                terminal.js · logoFormation.js · portraitReveal.js · index.js
    home/                     eyeArt.js · eyes.js · index.js (interaction + zoom) · calibration.js
    cyberIntro/               prep.js · segments.js · clips.js (effect clips) · index.js
    creativeIntro/            index.js  ← placeholder; the future creative intro goes here
  portfolio/
    cyber/                    cybersecurity overview and individual case studies
    creative/page.js          published creative work and capabilities
    archive/page.js           search and filters
    contact/page.js           email, LinkedIn, GitHub and Behance
  content/                    profile, project, creative and archive data
  styles/                     tokens · base · stage · terminal · home · dashboard
  assets/                     optimised production assets: portrait 960/1440/2172, logo,
                              eyes/face-detail.webp (2× face from the PSD master),
                              cyber/*.webm|mp4 effect clips + collage textures
source-assets/                your original logo + portrait, untouched
docs/ANIMATION_BREAKDOWN.md   shot-by-shot analysis: native vs exported assets
public/                       _headers for Netlify and .htaccess for Apache directory indexes
```

## 3. How each animation works

All three timed sequences work the same way. **One clock (`t`, in seconds) drives everything, and every frame is a pure function of `t`.** That is why Skip, seeking, orientation changes and the debug freeze all work for free.

* **Main intro:** `scenes/mainIntro/index.js` advances `t` and calls each stage's `render(t)`. Stages:
  * `terminal.js` writes real text into the DOM.
  * `logoFormation.js` moves canvas particles and the CSS-3D logo with shared projection maths.
  * `portraitReveal.js` runs the mask plus the dust.
  The state machine is updated from `t` (BOOT → LOGO_FORMATION → LOGO_REVEAL → PORTRAIT_REVEAL).
* **Eye transformation and home:** `scenes/home/index.js`. The irises are drawn by `eyeArt.js` into two canvases that live inside the portrait layer, so they always move with the photo.
* **Eye states:** `scenes/home/eyeArt.js` draws three states: natural (untouched photo), transformed (lens / biometric iris), and active (selected side). Two small maps cut from your photo (`eyes.js → buildPhotoMaps`) put the real lashes, lid shading and catchlights back on top of the artwork, so it sits *inside* the eye.
* **Eye journey:** `core/camera.js` runs one continuous camera move through the stops in `config/interaction.js → camera.stops`: portrait → face → eye → standalone iris → through the pupil. The iris size on screen is interpolated in log-space with a monotone cubic, so there are no stops and no cuts. The focus glides from between the eyes onto the selected eye. Logo, portrait, the 2× face-detail layer and the eye layers share one transform (`#world`).
  * When the iris is large enough, a full-screen canvas (`#portal`) redraws the *same* iris with the same geometry, the same photo lighting and an exact aperture/pupil shape. The photo defocuses into a vignette at this point, so it never pixelates.
  * During the last stretch, the next world (cyber intro, or creative light) is revealed **through the pupil / aperture**, using a CSS `clip-path` built from that exact shape.
  * The way home is the same journey in reverse.
* **Cyber intro:** `scenes/cyberIntro/segments.js` has one draw function per native shot. `clips.js` layers three effect clips on top (hologram, energy vortex, smoke logo reveal), synced to the intro clock. They are screen-blended where only their light should show. If a clip isn't ready in time, the native version of that shot is drawn instead. Clips and data are prefetched only when the visitor shows interest in the cyber side.

## 4. Changing timings

Open `src/config/mainIntro.js` or `src/config/cyberIntro.js`. Every stage has `[start, end]` in seconds, measured from the reference videos. Example: to make the logo hold longer before the portrait appears, increase `portrait.reveal` (and `totalDuration` if needed). Stages are not shifted automatically, so keep them in order.

Other knobs:
* `site.mainIntroOncePerSession`: replay the full intro on every refresh, or only once.
* `cyberIntro.shortOnRepeat`: repeat visits in a session see only the last 7 s.
* `interaction.camera.zoomDuration` / `returnDuration`: speed of the eye journey.

## 5. Replacing assets

* **Logo:** replace `src/assets/logo/gs-logo.png` (keep transparency). Particle targets, the wireframe, the sheen mask and the cyber-intro logo all regenerate from it automatically. If the aspect ratio changes, update `LOGO_ASPECT` in `core/layout.js`.
* **Portrait:** export three widths (960, 1440, 2172+) as WebP with transparency into `src/assets/portrait/`. Update `config/portrait.js` (`width`, `height`, `sources`), then **recalibrate the eyes** (§6).
* Originals stay in `source-assets/`. The reference videos (78 MB) and the 372 MB PSD are not bundled. Keep them in your own archive.

## 6. Recalibrating the eyes

1. Open `/?calibrate` (with `npm run dev`). The home scene shows circles, crosshairs and the dashed eyelid shapes.
2. Use these keys:
   * **Tab** switches the eye.
   * **Arrow keys** move it (hold **Shift** for 10 px steps).
   * **+ / −** change the iris radius.
   * **O** hides the effects to compare with the photo.
3. Press **C** to copy the values. Paste them into `config/portrait.js → eyes`.
4. The eyelid shapes (`opening`) are in iris-radius units around the centre: corners, top of the upper lid and bottom of the lower lid. Nudge them if the effect touches the lids.

Coordinates are always relative to the portrait image, never the viewport.

## 7. Desktop and mobile layouts

`config/portrait.js → composition`:
* `landscape`: measured from the final frame of the main intro in a 1920 × 1080 design frame. It scales with viewport height and never overflows the width.
* `portrait` (phones held upright, tall tablets): a separate composition. The logo rises to frame the head, so it stays complete, and the portrait is anchored to the bottom. Values are fractions of the viewport.
* `landscapeFromAspect`: the aspect ratio where the layout switches.

Labels on desktop sit beside the portrait at eye height. On phones they become two bottom buttons, and you tap an eye or a button, then swipe up or press Enter. Styles are in `styles/home.css` (`.is-landscape` / `.is-portrait`).

## 7b. Homepage camera: A → B → C

`config/portrait.js → homeLayouts`. **B is the permanent homepage** (`active: 'B'`).
* **A** is the exact final frame of the intro.
* When the eyes have transformed, the camera pushes in from **A to B** (`dolly` seconds).
* Selecting an eye flies **B → C → eye → iris → through the pupil** as one curve. The "face" stop of the journey *is* layout C (`camera.solve(..., via)`).
* Returning home flies the same path backwards and settles on B.

Phones and tablets use the portrait-composition values (`{ landscape, portrait }` pairs). To tune the framing, change `scale` / `eyesAtY` for B and `faceWidthOfVw` / `eyesAtY` for C.

## 7c. Effect clips (cyber intro)

Release builds use native canvas effects and procedural collage. Reference footage and stills stay outside the public repository. Where a complete set of reference assets exists in a local working copy, the development server can use it for comparison. Timings live in `clips.js` under `CLIPS`.

## 8. Updating portfolio content

- Add case studies, credentials and career milestones in `src/content/cybersecurity.js`. Give each project a unique lowercase, hyphenated slug and label its scope as independent work, assessed training or a self-owned lab. Add public evidence links where available.
- Add public creative work in `src/content/creative.js` and update profile links and the mailbox in `src/content/profile.js`. Keep the HTML fallback address in `index.html` in sync with the profile mailbox.
- `src/content/archive.js` combines projects, published creative work and credentials for search and filters.
- The published content draws from public professional profiles. Additional employment history, education and creative credits need confirmed details and approved materials. [LinkedIn](https://in.linkedin.com/in/gururaj-seethur) · [GitHub](https://github.com/gururajseethur) · [Behance](https://www.behance.net/gururajseethur)

## 9. Integrating the future creative intro

`scenes/creativeIntro/index.js` is a placeholder with the same interface as the cyber intro: `resize(w, h)`, `play(options, done)`, `tick(dt)`, `skip()`, `hide()`, `running`.

To plug in the real animation:
1. Build it in that file (or a new folder), keeping the interface. Start from the camera-lens iris at full screen (`drawEye(g, 'creative', …)` is available), as the cyber intro does.
2. Call `done()` when it ends. `main.js` then shows `portfolio/creative/page.js`.
3. Nothing in the main intro, home scene or cyber experience needs to change.

## 10. Build and deploy

Open a pull request against `main` for portfolio updates. Keep the PR branch up to date with `main` and wait for the Netlify Deploy Preview and its checks before merging. A merge to `main` starts the automatic production deploy.

```bash
npm run build      # → dist/
```

Netlify builds from `portfolio/` and publishes `portfolio/dist/`. The build produces linked pages at their public paths, page-specific metadata, a `404.html` for unknown paths, and a `_headers` file. These also work for a manual Netlify deployment of `dist/`. The site uses self-hosted assets and external same-origin scripts and styles. The policy blocks browser connections to APIs, remote embeds, workers, and web form submissions. Email and LinkedIn are ordinary outbound contact links.

For Vercel, deploy from this source directory so the host reads `vercel.json`. Other hosts need the same HTTPS settings and security headers, directory indexes for clean URLs, and a custom 404 handler.

For offline review, open `dist-single/index.html` in a browser. It uses `#/cybersecurity`-style routes from disk. The offline preview contains inline assets for portability. The hosting package uses external, same-origin scripts and styles with a strict content security policy.

## Accessibility and performance

* **Skip intro:** a button or **Esc**.
* **Replay intro:** a button on the homepage.
* **Keyboard:** Tab to the labels, ← / → to select, Enter to go, Esc to cancel a zoom.
* **Reduced motion:** a 3 s fade intro, no particles, and the zoom is replaced by a quick transition.
* **Static fallback navigation:** appears if JavaScript or the animation fails to start, and asset failures fall back gracefully.
* **Adaptive quality** (`core/quality.js`): a frame-time governor steps between five levels as rendering load changes. Cinematic scenes use elapsed time while the tab is visible, with a cap for system sleep or long interruptions.
* **Other device adaptation:** loops idle when their scene is hidden. Cyber-intro data is built lazily on first entry. The static smoke background is painted once and drifted by the GPU. Profiling notes are in `docs/PERFORMANCE.md`.
* **Audio:** none (the source track is silent). To add sound, put a file in `src/assets/` and add a toggle next to `#skipBtn`. Start it muted to respect autoplay rules.
