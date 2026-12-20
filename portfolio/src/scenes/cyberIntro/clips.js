/**
 * EFFECT CLIPS — short video layers for the shots that native Canvas cannot match
 * (volumetric hologram, energy vortex, smoke logo reveal).
 *
 * INTERIM SOURCE: these were cut from the rendered "My cybersecurity intro.mp4" because the
 * After Effects project was not supplied. Swap in proper AE exports (same names) at any time:
 * src/assets/cyber/<name>.webm (VP9) and <name>.mp4 (H.264). Nothing else needs to change.
 *
 * Each clip is a real <video> layered over the native canvas:
 *   blend 'normal' → full-frame shot, 'screen' → only the light is added (black = transparent),
 * so smoke and energy sit on top of the live, responsive scene. The intro clock drives them;
 * if a clip is not ready in time, the native fallback for that shot is drawn instead.
 */
import holoWebm from '../../assets/cyber/hologram.webm?url';
import holoMp4 from '../../assets/cyber/hologram.mp4?url';
import vortexWebm from '../../assets/cyber/vortex.webm?url';
import vortexMp4 from '../../assets/cyber/vortex.mp4?url';
import smokeWebm from '../../assets/cyber/logo-smoke.webm?url';
import smokeMp4 from '../../assets/cyber/logo-smoke.mp4?url';
import { clamp, smoothstep } from '../../core/util.js';

/** Clip windows are in intro seconds (the clips were cut at these points of the reference). */
export const CLIPS = {
  hologram: { webm: holoWebm, mp4: holoMp4, start: 0.0, end: 3.65, fadeIn: 0.0, fadeOut: 0.05, blend: 'normal', fit: 'cover', position: '42% 50%' },
  vortex: { webm: vortexWebm, mp4: vortexMp4, start: 9.0, end: 12.3, fadeIn: 0.45, fadeOut: 0.15, blend: 'screen', fit: 'cover', position: '50% 50%' },
  smoke: { webm: smokeWebm, mp4: smokeMp4, start: 12.0, end: 15.3, fadeIn: 0.08, fadeOut: 0.35, blend: 'screen', fit: 'logo', position: '50% 50%' },
};

/**
 * Box for a clip on screen. 'cover' fills the viewport; 'logo' scales the clip so that the GS
 * logo inside it lands exactly on the resting-logo rectangle (measured in the reference at
 * 1920 × 1080: x 670, y 256, width 580), so the native logo can take over invisibly.
 */
export function clipBox(kind, V) {
  const coverK = Math.max(V.w / 1920, V.h / 1080);
  if (CLIPS[kind].fit === 'logo') {
    const k = V.portrait ? Math.min(coverK, (V.w * 0.62) / 580) : coverK;
    const w = 1920 * k, h = 1080 * k;
    return { x: (V.w - w) / 2, y: (V.h - h) / 2, w, h, k };
  }
  const w = 1920 * coverK, h = 1080 * coverK;
  const [px, py] = CLIPS[kind].position.split(' ').map((p) => parseFloat(p) / 100);
  return { x: (V.w - w) * px, y: (V.h - h) * py, w, h, k: coverK };
}

/** Resting logo rectangle derived from the smoke clip mapping (keeps the hand-off exact). */
export function restingLogoRect(V) {
  const b = clipBox('smoke', V);
  return { x: b.x + 670 * b.k, y: b.y + 256 * b.k, w: 580 * b.k, h: 580 * b.k * (788 / 947) };
}

export function createClips(root) {
  const vids = {};
  let loading = false;
  let lastV = null;

  function load() {
    if (loading) return;
    loading = true;
    for (const [name, c] of Object.entries(CLIPS)) {
      if (!c.webm && !c.mp4) continue;
      const v = document.createElement('video');
      v.className = `fx-clip fx-${name}`;
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.style.mixBlendMode = c.blend;
      if (c.webm) { const s1 = document.createElement('source'); s1.src = c.webm; s1.type = 'video/webm; codecs=vp9'; v.append(s1); }
      if (c.mp4) { const s2 = document.createElement('source'); s2.src = c.mp4; s2.type = 'video/mp4'; v.append(s2); }
      v.addEventListener('error', () => { v.dataset.failed = '1'; }, true);
      root.appendChild(v);
      vids[name] = v;
      v.load();
    }
    if (lastV) layout(lastV);
  }

  function layout(V) {
    lastV = V;
    for (const [name, v] of Object.entries(vids)) {
      const b = clipBox(name, V);
      Object.assign(v.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
    }
  }

  /** Is the clip able to show this frame? (false → draw the native fallback) */
  function ready(name) {
    const v = vids[name];
    return !!v && !v.dataset.failed && v.readyState >= 2;
  }

  /**
   * Sync every clip to the intro clock.
   * @param frozen  debug freeze: seek without playing
   */
  function sync(time, { frozen = false, playing = true } = {}) {
    const state = {};
    for (const [name, c] of Object.entries(CLIPS)) {
      const v = vids[name];
      if (!v) { state[name] = false; continue; }
      const inside = time >= c.start && time < c.end;
      if (!inside || !ready(name)) {
        v.style.opacity = 0;
        if (!v.paused) v.pause();
        state[name] = false;
        continue;
      }
      const local = time - c.start;
      const a = (c.fadeIn ? smoothstep(0, c.fadeIn, local) : 1) * (1 - smoothstep(c.end - c.start - c.fadeOut, c.end - c.start, local));
      v.style.opacity = clamp(a).toFixed(3);
      if (frozen || !playing) {
        if (!v.paused) v.pause();
        if (Math.abs(v.currentTime - local) > 0.02) v.currentTime = local;
      } else {
        if (Math.abs(v.currentTime - local) > 0.15) v.currentTime = local;
        if (v.paused) v.play().catch(() => { v.dataset.failed = '1'; });
      }
      state[name] = true;
    }
    return state;
  }

  function stop() { for (const v of Object.values(vids)) { v.pause(); v.style.opacity = 0; } }

  return { load, layout, sync, stop, ready, get loaded() { return loading; } };
}
