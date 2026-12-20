# Performance notes (revision 3)

## How it was profiled

Each scene was profiled with Chrome DevTools Protocol (tracing plus the JS sampling profiler) through Playwright. Two configurations were used: desktop at 1440×900 and phone at 390×844 with DPR 3. The test machine has no GPU, so Chrome falls back to SwiftShader, a software renderer. Absolute fps is therefore **much lower than on any real phone or laptop**. The figures below are useful for finding *where* time goes, not for predicting real-device smoothness.

## What the profile showed

- **JavaScript was about 10% of frame time.** The particle maths, eye drawing and camera solve were not the bottleneck.
- **Most of the time went to uploading canvases and compositing layers**, through Commit and Graphics.Pipeline / DrawAndSwap. Each full-screen canvas that changes every frame must be re-uploaded, and every stacked translucent layer is blended again.
- **Isolated by A/B tests**, toggling one layer at a time:

  | Variant | Particle swarm | Reverse journey |
  |---|---|---|
  | Everything on | 47.6 fps | 20.9 fps |
  | Smoke background removed | 59.6 fps | 16.9 fps |
  | Zoom vignette removed | 54.2 fps | 31.1 fps |

## What was changed

| Area | Change |
|---|---|
| Background | The smoke is painted **once** to a static canvas and drifted with a CSS transform on the GPU. The animated canvas only draws stars and embers, and their count follows the quality level. |
| Light rays (logo formation) | Pre-rendered to a cached 512 px texture, then rotated with one `drawImage` per frame instead of being re-stroked. |
| Zoom vignette | Was a full-screen canvas redrawn every frame. It is now one static gradient element moved by `translate3d` + `scale`, and set to `display:none` when invisible. |
| Eye layers | Off-screen eyes are culled. Resolution is capped during close-ups. Reallocation only happens on a change of 30% or more. |
| Face-detail layer | Its opacity is quantised and promoted (`will-change`), so the photo layer under it isn't repainted. |
| Glows | `shadowBlur` was replaced with pre-blurred sprites, double strokes and gradients. |
| Cyber intro | While the hologram clip covers the screen, no canvas work is done. The canvas DPR follows the quality level. |
| Portrait assembly | Trail echoes and dust density follow the quality level. |
| Adaptive quality | `core/quality.js` uses a frame-time EMA with hysteresis. It steps down after 0.8 s over 26 ms and up after 6 s under 15 ms, with a 2.5 s cooldown. It has five levels from ultra (DPR 2) to minimum (DPR 0.75, 45% particles). |
| Timing | All clocks use real elapsed time, capped at 0.25 s per frame. **A slow device drops frames, never seconds**, so the choreography stays in sync with the reference timing. |

Visual quality was not traded for benchmark numbers. The top levels render exactly as before, and a device only steps down if it actually can't keep up.

## Results on the test machine (software rendering)

| Scene | Desktop 1440×900 | Phone 390×844 |
|---|---|---|
| Boot terminal | 60 | 60 |
| Particle swarm | 29 | 60 |
| Logo formation | 30 | 60 |
| Portrait assembly | 21 | 22 |
| Homepage idle | 26–28 | 60 |
| Zoom: through layout C | 23 | 60 |
| Zoom: eye close-up | 28 | 60 |
| Zoom: through pupil | 23 | 29 |
| Cyber intro (scan / glitch) | 60 | 60 |
| Dashboard | 60 | 60 |

The desktop numbers are low because SwiftShader composites 1440×900 layers on two CPU cores. On a GPU, compositing is close to free, which is the main cost here. The portrait assembly and through-pupil frames remain the heaviest scenes. On real hardware, check them first.

## Still to verify on real devices

Real Safari / iOS and real GPU devices could not be tested here, because the Playwright WebKit download was blocked. Before launch, check:

1. **iPhone (Safari) and a mid-range Android phone (Chrome):**
   - Full intro, then the homepage.
   - Tap an eye and swipe up.
   - Return, then repeat three times.
2. **Desktop Safari:**
   - Hover both eyes.
   - Scroll into an eye.
   - Use Back / Forward.
3. **Low Power Mode on iOS** (caps rAF at 30 fps): the timing should stay identical, with the quality level stepping down.
4. **Effect clips on iOS:**
   - The WebM files fall back to MP4.
   - The clips should autoplay muted inline.
   - If they don't, the native fallback drawing takes over automatically.

To see which level a device settled on, open `?debug` and read `html[data-quality]`.
