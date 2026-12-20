/**
 * ATMOSPHERIC BACKGROUND — black space, soft silver smoke streaks, faint stars and embers.
 *
 * Split for performance (profiling showed full-screen canvas uploads dominate):
 *   • base gradient + left shade  → static CSS (never redrawn)
 *   • smoke streaks               → painted ONCE into a canvas; the slow drift is a CSS
 *                                   transform animation, so the GPU moves it for free
 *   • stars / embers / warp       → the only per-frame canvas, at adaptive resolution
 */
import { seeded, fitCanvas, clamp, lerp } from '../core/util.js';
import { particles as PC } from '../config/particles.js';

export function createBackground(canvas, quality) {
  const ctx = canvas.getContext('2d');
  // Static layers (inserted behind the stars canvas).
  const base = document.createElement('div');
  base.className = 'bg-base';
  const smoke = document.createElement('canvas');
  smoke.className = 'bg-smoke';
  const shade = document.createElement('div');
  shade.className = 'bg-shade';
  base.append(smoke, shade);
  canvas.parentNode.insertBefore(base, canvas);

  let W = 0, H = 0, dpr = 1;
  const rand = seeded(42);
  const stars = Array.from({ length: PC.ambientStars }, () => ({
    x: rand(), y: rand(), z: 0.3 + rand() * 0.7, tw: rand() * 6.28, ember: rand() < 0.12,
  }));
  let lastIntensity = -1, lastSmoke = -1;

  function paintSmoke() {
    // Low-res texture, twice the viewport width so the CSS drift can loop seamlessly.
    const sw = Math.max(64, Math.round(W / 4)), sh = Math.max(64, Math.round(H / 4));
    smoke.width = sw * 2; smoke.height = sh;
    const g = smoke.getContext('2d');
    const r = seeded(7);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < 26; i++) {
        const y = sh * (0.3 + Math.pow(r(), 0.7) * 0.68);
        const len = sw * (0.6 + r() * 1.2);
        const x = r() * sw * 2;
        const th = sh * (0.015 + r() * 0.06);
        const a = 0.03 + r() * 0.08;
        const rot = -0.06 + r() * 0.05;
        const tone = 150 + Math.floor(r() * 80);
        for (const off of [0, -sw * 2, sw * 2]) {
          g.save();
          g.translate(x + off, y);
          g.rotate(rot);
          g.scale(len / th, 1);
          const grad = g.createRadialGradient(0, 0, 0, 0, 0, th);
          grad.addColorStop(0, `rgba(${tone},${tone},${tone + 8},${a})`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = grad;
          g.beginPath(); g.arc(0, 0, th, 0, Math.PI * 2); g.fill();
          g.restore();
        }
      }
    }
  }

  function resize(w, h) {
    W = w; H = h;
    dpr = fitCanvas(canvas, w, h, quality ? quality.dpr('fx') : 1.5);
    paintSmoke();
  }
  if (quality) quality.onChange(() => { if (W) dpr = fitCanvas(canvas, W, H, quality.dpr('fx')); });

  /**
   * @param {number} time   seconds (free-running clock)
   * @param {object} o      { intensity 0–1, smoke 0–1, warp: {x,y,amount} | null }
   */
  function render(time, o = {}) {
    const intensity = o.intensity ?? 1;
    const smokeAmt = (o.smoke ?? 1) * intensity;
    if (Math.abs(intensity - lastIntensity) > 0.004) { base.style.opacity = intensity.toFixed(3); lastIntensity = intensity; }
    if (Math.abs(smokeAmt - lastSmoke) > 0.004) { smoke.style.opacity = smokeAmt.toFixed(3); lastSmoke = smokeAmt; }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (intensity <= 0.001) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const warp = o.warp;
    const count = Math.round(stars.length * (quality ? quality.level.stars : 1));
    for (let i = 0; i < count; i++) {
      const s = stars[i];
      const x = ((s.x + time * 0.004 * s.z) % 1) * W;
      let y = (s.y - (s.ember ? time * 0.01 * s.z : 0)) % 1;
      y = (y < 0 ? y + 1 : y) * H;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.3 + s.tw);
      const a = (s.ember ? 0.55 : 0.35) * tw * s.z * intensity;
      ctx.fillStyle = s.ember ? `rgba(255,140,60,${a})` : `rgba(200,215,230,${a})`;
      if (warp && warp.amount > 0.01) {
        const dx = x - warp.x, dy = y - warp.y;
        const d = Math.hypot(dx, dy) || 1;
        const len = clamp(warp.amount) * d * 0.35;
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = lerp(1.2, 2, s.z);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (dx / d) * len, y + (dy / d) * len); ctx.stroke();
      } else {
        const r = s.ember ? 1.1 : 0.6 + s.z * 1.1;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
  }

  return { resize, render };
}
