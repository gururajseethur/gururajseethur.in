/**
 * STAGE D — PORTRAIT ASSEMBLY
 *
 * The real portrait is cut into small tiles. Each tile streaks in from the upper right
 * (stretched like a smear, with a faint trail), lands in its exact place and is stamped into
 * an assembly buffer. The order follows a ragged bottom-to-top front, like the reference,
 * rather than a straight mask edge. Atmospheric dust in the portrait's own colours drifts
 * through the front. When every tile has landed, the real <img> takes over invisibly.
 */
import { mainIntro } from '../../config/mainIntro.js';
import { ease, seeded, clamp, lerp, hash01 } from '../../core/util.js';

const R = mainIntro.portrait;

function alphaMap(img, w) {
  const h = Math.round(w * img.naturalHeight / img.naturalWidth);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  return { data: g.getImageData(0, 0, w, h).data, w, h };
}

function sampleDust(map, count) {
  const { data: d, w: sw, h: sh } = map;
  const pool = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) pool.push(i);
  const rand = seeded(555);
  const out = [];
  for (let n = 0; n < count && pool.length; n++) {
    const i = pool[Math.floor(rand() * pool.length)];
    const px = (i / 4) % sw, py = Math.floor(i / 4 / sw);
    out.push({
      u: (px + rand()) / sw, v: (py + rand()) / sh,
      col: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`,
      dx: 0.1 + rand() * 0.5, dy: -0.03 - rand() * 0.25,
      size: 0.8 + rand() * 1.8, life: R.dustLife * (0.6 + rand() * 0.6),
    });
  }
  out.sort((a, b) => (a.col < b.col ? -1 : 1));
  return out;
}

/** Time share at which the assembly front reaches a given share of the portrait height. */
const inverseReveal = (y) => clamp(y); // linear front: matches the reference at 16.75 / 17.75 / 18.25 s

export function createPortraitReveal({ portraitImgEl, getLayout, tier, img }) {
  const [r0, r1] = R.reveal;
  const map = img ? alphaMap(img, 200) : null;
  const dust = map ? sampleDust(map, Math.round(tier.logo * 0.5)) : [];

  // ---- tiles ----
  const cols = tier.logo >= 7000 ? 112 : tier.logo >= 4200 ? 88 : 60;
  const rows = img ? Math.round(cols * img.naturalHeight / img.naturalWidth) : 0;
  const tiles = [];
  if (map) {
    const rand = seeded(909);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        // keep tiles that contain any part of the cut-out portrait
        let cover = 0;
        for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
          const mx = Math.min(map.w - 1, Math.floor(((i + (sx + 0.5) / 3) / cols) * map.w));
          const my = Math.min(map.h - 1, Math.floor(((j + (sy + 0.5) / 3) / rows) * map.h));
          cover = Math.max(cover, map.data[(my * map.w + mx) * 4 + 3]);
        }
        if (cover < 10) continue;
        const vc = (j + 0.5) / rows;
        const n = hash01(i * 7 + 3, j * 13 + 1);
        const front = clamp((1.06 - vc) / 1.12 + (n - 0.5) * 0.09);   // ragged bottom-to-top front
        tiles.push({
          i, j, land: r0 + inverseReveal(front) * (r1 - r0) * 0.97 + 0.04,
          life: 0.55 + rand() * 0.6,
          dx: 0.06 + rand() * 0.42, dy: -0.02 - rand() * 0.2,
        });
      }
    }
    tiles.sort((a, b) => a.land - b.land);
  }

  // Assembly buffer at display resolution.
  const acc = document.createElement('canvas');
  const actx = acc.getContext('2d');
  let stamped = 0, lastT = -1, accKey = '';

  function resetAcc(P) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    acc.width = Math.max(1, Math.round(P.w * dpr));
    acc.height = Math.max(1, Math.round(P.h * dpr));
    actx.clearRect(0, 0, acc.width, acc.height);
    stamped = 0;
  }

  /** Integer-aligned destination rect of tile (i, j) in the buffer (no seams). */
  function tileRect(i, j) {
    const x0 = Math.round((i / cols) * acc.width), x1 = Math.round(((i + 1) / cols) * acc.width);
    const y0 = Math.round((j / rows) * acc.height), y1 = Math.round(((j + 1) / rows) * acc.height);
    return [x0, y0, x1 - x0, y1 - y0];
  }

  function renderDom(t) {
    const done = t >= r1 + 0.12;
    portraitImgEl.style.visibility = done ? 'visible' : 'hidden';
    portraitImgEl.style.maskImage = 'none';
    portraitImgEl.style.webkitMaskImage = 'none';
  }

  function renderParticles(ctx, t) {
    if (!img || t < r0 - 1.2 || t > r1 + 0.45) return;
    const fxScale = ctx.getTransform().a; // the fx canvas is pre-scaled by the device pixel ratio
    const L = getLayout();
    const P = L.portrait;
    const key = `${Math.round(P.w)}x${Math.round(P.h)}`;
    if (key !== accKey || t < lastT) { accKey = key; resetAcc(P); }
    lastT = t;
    const W0 = img.naturalWidth, H0 = img.naturalHeight;

    // Stamp every tile that has landed.
    while (stamped < tiles.length && tiles[stamped].land <= t) {
      const tl = tiles[stamped++];
      const [x, y, w, h] = tileRect(tl.i, tl.j);
      actx.drawImage(img, (tl.i / cols) * W0, (tl.j / rows) * H0, W0 / cols, H0 / rows, x, y, w, h);
    }
    // Landed part of the portrait (cross-fades into the real <img> at the very end).
    ctx.globalAlpha = 1 - clamp((t - (r1 + 0.12)) / 0.3);
    if (ctx.globalAlpha > 0) ctx.drawImage(acc, P.x, P.y, P.w, P.h);

    // Tiles in flight: thin smears of real photo pixels, stretched along their path
    // (rising to the right, as in the reference), each with a fading trail.
    const tw = P.w / cols, th = P.h / rows;
    // Fewer trail echoes when adaptive quality has lowered the particle budget.
    const TRAILS = (tier.fraction ?? 1) >= 0.95 ? [[0.22, 0.12], [0.11, 0.25], [0, 0.9]] : [[0.14, 0.22], [0, 0.9]];
    const dustFrac = tier.fraction ?? 1;
    for (let n = stamped; n < tiles.length; n++) {
      const tl = tiles[n];
      const k = (t - (tl.land - tl.life)) / tl.life;
      if (k < 0) { if (tl.land - 1.2 > t) break; continue; } // sorted by landing time
      const sx = (tl.i / cols) * W0, sy = (tl.j / rows) * H0;
      const dirX = tl.dx * P.w, dirY = tl.dy * P.h;
      const ang = Math.atan2(-dirY, -dirX);
      for (const [lag, aMul] of TRAILS) {
        const kk = clamp(k - lag);
        if (kk <= 0) continue;
        const e = ease.outCubic(kk);
        const stretch = 1 + 7 * Math.pow(1 - e, 1.5);
        const thin = lerp(0.35, 1, e);
        const cx = P.x + (tl.i + 0.5) * tw + dirX * (1 - e);
        const cy = P.y + (tl.j + 0.5) * th + dirY * (1 - e);
        ctx.globalAlpha = clamp(kk * 2.5) * aMul;
        if (stretch > 1.05) {
          ctx.setTransform(fxScale, 0, 0, fxScale, 0, 0);
          ctx.translate(cx, cy); ctx.rotate(ang);
          ctx.drawImage(img, sx, sy, W0 / cols, H0 / rows, -tw * stretch / 2, -th * thin / 2, tw * stretch, th * thin);
          ctx.setTransform(fxScale, 0, 0, fxScale, 0, 0);
        } else {
          ctx.drawImage(img, sx, sy, W0 / cols, H0 / rows, cx - tw / 2, cy - th / 2, tw, th);
        }
      }
    }

    // Atmospheric dust streaks.
    const s = L.unit;
    let lastCol = '';
    for (let di = 0; di < dust.length; di++) {
      const d = dust[di];
      if ((di % 100) / 100 >= dustFrac) continue;
      const land = r0 + inverseReveal((1.06 - d.v) / 1.12) * (r1 - r0);
      const k = (t - (land - d.life)) / d.life;
      if (k < 0 || k > 1.02) continue;
      const e = ease.outCubic(clamp(k));
      const x = P.x + d.u * P.w + d.dx * P.w * (1 - e);
      const y = P.y + d.v * P.h + d.dy * P.h * (1 - e);
      if (d.col !== lastCol) { ctx.fillStyle = d.col; lastCol = d.col; }
      ctx.globalAlpha = clamp(k * 4) * (k > 0.85 ? (1.02 - k) / 0.17 : 1) * 0.8;
      const r = d.size * s * lerp(2.2, 1.1, e);
      ctx.fillRect(x - r, y - r * 0.5, r * 2 * lerp(5, 1, e), r);
    }
    ctx.globalAlpha = 1;
  }

  return { renderDom, renderParticles };
}
