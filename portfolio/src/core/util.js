/** Small maths helpers shared by every renderer. */

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
/** 0 → 1 as t moves from a to b (clamped). */
export const progress = (t, a, b) => clamp((t - a) / (b - a));
export const smoothstep = (a, b, t) => {
  const x = progress(t, a, b);
  return x * x * (3 - 2 * x);
};

export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inCubic: (t) => t * t * t,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2),
};

/** Deterministic random generator so every frame of an animation can be recomputed exactly. */
export function seeded(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** Hash two integers into a 0–1 value (stateless randomness). */
export function hash01(a, b = 0) {
  let h = (a * 374761393 + b * 668265263) >>> 0;
  h = ((h ^ (h >>> 13)) * 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Interpolate through [[time, value], ...] keyframes. */
export function keyframes(list, t) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    if (t <= list[i][0]) {
      const [t0, v0] = list[i - 1];
      const [t1, v1] = list[i];
      return lerp(v0, v1, (t - t0) / (t1 - t0));
    }
  }
  return list[list.length - 1][1];
}

/** Resize a canvas to its CSS size × device pixel ratio (capped). Returns the scale used. */
export function fitCanvas(canvas, cssW, cssH, maxDpr = 2) {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.max(1, Math.round(cssW * dpr));
  const h = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  return dpr;
}

export const prefersReducedMotion = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isTouchDevice = () =>
  window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
