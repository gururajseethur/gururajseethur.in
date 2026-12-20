/**
 * ADAPTIVE QUALITY — keeps animations smooth on slower devices without changing timing.
 *
 * Profiling (Chrome tracing, see docs/PERFORMANCE.md) showed the main cost is not JavaScript
 * but uploading and compositing large canvases every frame. So the governor's main lever is
 * the internal resolution of the full-screen effect canvases, plus the particle budget.
 *
 * It watches real frame times and steps quality down when frames are consistently slow, and
 * back up (cautiously) when there is headroom. Animation clocks run on real elapsed time, so a
 * slower device shows fewer frames but the same choreography and duration.
 */
const LEVELS = [
  { name: 'ultra', fxDpr: 2, portalDpr: 2, introDpr: 1.75, particles: 1, stars: 1 },
  { name: 'high', fxDpr: 1.5, portalDpr: 1.5, introDpr: 1.5, particles: 1, stars: 1 },
  { name: 'medium', fxDpr: 1.25, portalDpr: 1.25, introDpr: 1.25, particles: 0.8, stars: 0.75 },
  { name: 'low', fxDpr: 1, portalDpr: 1, introDpr: 1, particles: 0.6, stars: 0.5 },
  { name: 'minimum', fxDpr: 0.75, portalDpr: 0.85, introDpr: 0.85, particles: 0.45, stars: 0.35 },
];

export function createQuality({ startLevel = 1, debug = false } = {}) {
  let level = startLevel;
  let ema = 16.7;
  let slowFor = 0, fastFor = 0, cooldown = 0;
  const listeners = new Set();
  const deviceDpr = Math.max(1, window.devicePixelRatio || 1);

  function set(l, reason) {
    l = Math.max(0, Math.min(LEVELS.length - 1, l));
    if (l === level) return;
    level = l;
    cooldown = 2.5; // seconds before another change
    if (debug) console.info(`[quality] → ${LEVELS[level].name} (${reason}, ${ema.toFixed(1)} ms)`);
    document.documentElement.dataset.quality = LEVELS[level].name;
    listeners.forEach((fn) => fn(LEVELS[level]));
  }

  return {
    get level() { return LEVELS[level]; },
    /** Device-aware resolution for a canvas of the given kind ('fx' | 'portal' | 'intro'). */
    dpr(kind) { return Math.min(deviceDpr, LEVELS[level][kind + 'Dpr'] || 1); },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    /**
     * Feed one frame. `busy` = a heavy scene is on screen (only then do we judge).
     * Ignores single hiccups and tab switches.
     */
    frame(dtMs, busy) {
      if (dtMs > 2000 || !busy) return;
      const sample = Math.min(dtMs, 250);
      ema = ema * 0.92 + sample * 0.08;
      const s = sample / 1000;
      if (cooldown > 0) { cooldown -= s; return; }
      if (ema > 26) { slowFor += s; fastFor = 0; } else if (ema < 15) { fastFor += s; slowFor = 0; } else { slowFor = fastFor = 0; }
      if (slowFor > 0.8) { slowFor = 0; set(level + 1, 'slow frames'); }
      if (fastFor > 6) { fastFor = 0; set(level - 1, 'headroom'); }
    },
    force(name) { const i = LEVELS.findIndex((l) => l.name === name); if (i >= 0) set(i, 'forced'); },
  };
}
