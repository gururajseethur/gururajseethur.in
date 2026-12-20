/**
 * VIRTUAL CAMERA — one transform for the whole scene (logo, portrait, eye layers).
 *
 * The eye journey is a continuous multi-stage move (config/interaction.js → camera.stops):
 *   homepage (layout B) → layout C close-up → eye close-up → standalone iris → through the pupil.
 * For a journey point t (0–1):
 *   1. the size of the selected iris on screen is interpolated through the stops in
 *      log-space with a monotone cubic curve (smooth speed, no stops, no overshoot),
 *   2. the focus point glides from between the eyes (face stop) onto the selected eye,
 *   3. that focus point moves from where it rests on screen to the viewport centre,
 *   4. the translation is solved so the focus lands exactly there: tx = P − s · F.
 * The camera always starts from the homepage "rest" camera (layout A/B/C), so the journey
 * begins exactly where the visitor is looking.
 */
import { interaction } from '../config/interaction.js';
import { ease, lerp, clamp, smoothstep } from './util.js';

/** Monotone cubic (Fritsch–Carlson) through points with zero end slopes. */
function monotone(xs, ys) {
  const n = xs.length;
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const tt = 3 / Math.sqrt(h); m[i] = tt * a * d[i]; m[i + 1] = tt * b * d[i]; }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h;
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
    return h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1];
  };
}

export function createCamera(worldEl) {
  const cam = { s: 1, tx: 0, ty: 0 };
  const C = interaction.camera;

  function apply() {
    worldEl.style.transform = `translate3d(${cam.tx}px, ${cam.ty}px, 0) scale(${cam.s})`;
  }

  /**
   * Camera state at journey point t for the given eye. Pure function.
   * @param rest  homepage camera (layout B) — the journey starts and ends here
   * @param via   layout C camera — the journey passes exactly through it at the 'face' stop
   */
  function solve(layout, eyeKey, t, rest = { s: 1, tx: 0, ty: 0 }, via = null) {
    t = clamp(t);
    const E = layout.eyes[eyeKey];
    const other = layout.eyes[eyeKey === 'cyber' ? 'creative' : 'cyber'];
    const m = Math.min(layout.vw, layout.vh);
    const halfDiag = Math.hypot(layout.vw, layout.vh) / 2;
    const r = E.r;

    // Iris size on screen at each stop (never smaller than the previous stop).
    const xs = [], ys = [];
    let prev = r * rest.s;
    for (const stop of C.stops) {
      let R;
      if (stop.name === 'portrait') R = prev;
      else if (stop.name === 'face' && via) R = Math.max(r * via.s, prev * 1.15);
      else if (stop.pupilCoversDiagonal) R = (halfDiag * stop.pupilCoversDiagonal) / 0.45; // pupil opens to 0.45 R
      else R = Math.max(stop.irisOfShortSide * m, prev * 1.25);
      xs.push(stop.at); ys.push(Math.log(R));
      prev = R;
    }
    const R = Math.exp(monotone(xs, ys)(t));
    const s = R / r;

    // Focus: between the eyes up to the face stop (layout C), then onto the selected eye.
    const faceAt = C.stops.find((x) => x.name === 'face').at;
    const eyeAt = C.stops.find((x) => x.name === 'eye').at;
    const mid = { x: (E.x + other.x) / 2, y: (E.y + other.y) / 2 + (via ? 0 : C.faceFocusDrop * r) };
    const onEye = via ? smoothstep(faceAt, eyeAt, t) : smoothstep(faceAt * 0.6, eyeAt, t);
    const F = { x: lerp(mid.x, E.x, onEye), y: lerp(mid.y, E.y, onEye) };

    // Where the focus point sits on screen.
    const centre = { x: layout.vw / 2, y: layout.vh / 2 };
    let P;
    if (via) {
      // B → C: the face glides to exactly where layout C frames it; C → eye: the eye moves to centre.
      const pB = { x: rest.tx + rest.s * mid.x, y: rest.ty + rest.s * mid.y };
      const pC = { x: via.tx + via.s * mid.x, y: via.ty + via.s * mid.y };
      if (t <= faceAt) {
        const e = ease.inOutSine(clamp(t / faceAt));
        P = { x: lerp(pB.x, pC.x, e), y: lerp(pB.y, pC.y, e) };
      } else {
        const e = ease.inOutCubic(clamp((t - faceAt) / (eyeAt - faceAt)));
        // the eye's own screen position at the C stop is where the second leg starts
        const eC = { x: via.tx + via.s * E.x, y: via.ty + via.s * E.y };
        const start = { x: lerp(pC.x, eC.x, onEye), y: lerp(pC.y, eC.y, onEye) };
        P = { x: lerp(start.x, centre.x, e), y: lerp(start.y, centre.y, e) };
      }
    } else {
      const restF = { x: rest.tx + rest.s * F.x, y: rest.ty + rest.s * F.y };
      const toCentre = ease.inOutCubic(clamp(t / (faceAt * 1.4)));
      P = { x: lerp(restF.x, centre.x, toCentre), y: lerp(restF.y, centre.y, toCentre) };
    }

    const tx = P.x - s * F.x, ty = P.y - s * F.y;
    return { s, tx, ty, screenEye: { x: tx + s * E.x, y: ty + s * E.y }, irisR: R, m };
  }

  return {
    get state() { return cam; },
    set(s, tx, ty) { cam.s = s; cam.tx = tx; cam.ty = ty; apply(); },
    reset() { cam.s = 1; cam.tx = 0; cam.ty = 0; apply(); },
    solve,
    /** Apply the solved journey for eye at point t and return the solution. */
    zoomTo(layout, eyeKey, t, rest, via) {
      const sol = solve(layout, eyeKey, t, rest, via);
      cam.s = sol.s; cam.tx = sol.tx; cam.ty = sol.ty;
      apply();
      return sol;
    },
    /** World point → screen point under the current camera. */
    toScreen(p) { return { x: cam.tx + cam.s * p.x, y: cam.ty + cam.s * p.y }; },
  };
}
