/**
 * CYBERSECURITY INTRO CONDUCTOR (≈19 s, recreated from "My cybersecurity intro.mp4").
 *
 * Native canvas shots + effect clips (clips.js) layered on top. It begins INSIDE the cyber
 * pupil (revealed through it during the eye zoom) and ends on the resting GS logo, a real
 * <img> that physically flies into the dashboard header — and back again on the way home.
 */
import { cyberIntro as CI } from '../../config/cyberIntro.js';
import { fitCanvas, smoothstep } from '../../core/util.js';
import { makeCanvas, portraitPointCloud, portraitSilhouette, bluePortrait, logoVariants, glitchTiles, dotPattern } from './prep.js';
import { drawHologram, drawScan, drawGlitch, drawEnergy, makeTendrils, drawLogoResolve, restingLogoRect } from './segments.js';
import { createClips } from './clips.js';
import stripUrl from '../../assets/cyber/collage-strip.webp?url';
import mapUrl from '../../assets/cyber/collage-map.webp?url';
import gridUrl from '../../assets/cyber/collage-grid.webp?url';
import noiseUrl from '../../assets/cyber/collage-noise.webp?url';

/** Low-res bloom buffer for the hologram fallback (never too coarse on phones). */
const makeGlow = (w, h) => { const k = Math.min(1, Math.max(0.25, 240 / Math.min(w, h))); return makeCanvas(w * k, h * k); };

export function createCyberIntro({ root, assets, tier, quality }) {
  const canvas = root.querySelector('canvas');
  const logoEl = root.querySelector('.cyber-intro-logo');
  const g = canvas.getContext('2d');
  const clips = createClips(root);
  let prepared = null;
  let V = { w: 1, h: 1, u: 1, portrait: false };
  let dpr = 1;
  let t = 0, running = false, frozen = false, onDone = null;

  /** Heavy preparation happens lazily, the first time the cyber world is approached. */
  function prepare() {
    if (prepared) return prepared;
    prepared = {
      cloud: portraitPointCloud(assets.portrait, Math.round(tier.logo * 2.2)),
      sil: portraitSilhouette(assets.portrait),
      blue: bluePortrait(assets.portrait),
      logo: logoVariants(assets.logo),
      tiles: glitchTiles(),
      tendrils: makeTendrils(Math.round(tier.logo * 0.28)),
      dots: dotPattern(g),
      glowCanvas: makeGlow(V.w, V.h),
      collage: null,
    };
    const parts = Object.entries({ strip: stripUrl, map: mapUrl, grid: gridUrl, noise: noiseUrl })
      .filter(([, url]) => url);
    const col = {};
    let n = 0;
    function finishPlate() {
      if (++n === parts.length && Object.keys(col).length) prepared.collage = col;
    }
    for (const [k, url] of parts) {
      const im = new Image();
      im.onload = () => { col[k] = im; finishPlate(); };
      im.onerror = finishPlate;
      im.src = url;
    }
    return prepared;
  }

  function resize(w, h) {
    dpr = fitCanvas(canvas, w, h, quality ? quality.dpr('intro') : 1.5);
    V = { w, h, u: Math.min(w, h) / 1080 * (w < h ? 1.6 : 1), portrait: w / h < 1.05 };
    if (prepared) { prepared.dots = dotPattern(g); prepared.glowCanvas = makeGlow(w, h); }
    clips.layout(V);
    placeLogo();
  }

  function placeLogo() {
    const r = restingLogoRect(V);
    Object.assign(logoEl.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
  }

  function render(time) {
    const A = prepare();
    const S = CI.segments;
    const on = clips.sync(time, { frozen, playing: running });
    // While the full-frame hologram clip covers everything, skip all canvas work.
    const covered = on.hologram && time < S.hologram[1] - 0.15;
    canvas.style.visibility = covered ? 'hidden' : '';
    if (covered) { logoEl.style.opacity = 0; return; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#030914';
    g.fillRect(0, 0, V.w, V.h);
    if (!on.hologram) drawHologram(g, time, V, A);       // native fallback
    drawScan(g, time, V, A);
    drawGlitch(g, time, V, A);
    drawEnergy(g, time, V, A, { bgOnly: on.vortex });
    // From the hold onward (or once the smoke clip hands over) the logo is a real <img>.
    const clipLogo = on.smoke || (clips.ready('smoke') && time >= S.flash[0] && time < S.hold[0] + 0.4);
    drawLogoResolve(g, time, V, A, { drawLogo: !clipLogo && time < S.hold[0], bgOnly: clipLogo });
    const domLogo = clipLogo ? smoothstep(14.75, 15.2, time) : (time >= S.hold[0] ? 1 : 0);
    logoEl.style.opacity = domLogo.toFixed(3);
    logoEl.style.filter = `brightness(1.2) contrast(1.05) drop-shadow(0 0 ${(6 + 6 * Math.sin(time * 1.4)).toFixed(1)}px rgba(25,230,240,${(0.18 * smoothstep(S.hold[0], S.hold[0] + 1, time)).toFixed(3)}))`;
  }

  function finish() {
    running = false;
    const cb = onDone; onDone = null;
    if (cb) cb();
  }

  return {
    resize,
    /** Start fetching clips and building data before the visitor arrives (on hover/selection). */
    prefetch() { clips.load(); prepare(); },
    play({ short = false } = {}, done) {
      clips.load();
      prepare();
      root.hidden = false;
      root.style.opacity = 1;
      canvas.style.opacity = '';
      t = short ? CI.shortVersionFrom : 0;
      frozen = false;
      onDone = done;
      running = true;
      render(t);
    },
    tick(dt) {
      if (!running) return;
      t += dt; // visible elapsed time: slow devices keep the same timing
      if (t >= CI.totalDuration) { t = CI.totalDuration; render(t); finish(); return; }
      render(t);
    },
    skip() { if (running) { t = CI.totalDuration; render(t); finish(); } },
    /** Show the final resting frame (used when flying back from the dashboard). */
    showHold() {
      prepare();
      running = false;
      root.hidden = false;
      t = CI.totalDuration;
      render(t);
    },
    get logoEl() { return logoEl; },
    get canvas() { return canvas; },
    hide() { root.hidden = true; running = false; clips.stop(); root.style.clipPath = ''; },
    get running() { return running; },
    get time() { return t; },
    /** Debug: freeze a frame (clips are seeked, not played). */
    seek(time) { clips.load(); prepare(); root.hidden = false; frozen = true; running = false; t = time; render(t); setTimeout(() => render(t), 600); setTimeout(() => render(t), 1500); },
  };
}
