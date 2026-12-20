/**
 * CYBERSECURITY INTRO — the individual shots. Each draw function is a pure function of the
 * local time and the viewport, so the whole intro can be skipped, seeked or re-laid-out.
 */
import { theme } from '../../config/theme.js';
import { cyberIntro as CI } from '../../config/cyberIntro.js';
import { portrait as PC } from '../../config/portrait.js';
import { clamp, ease, lerp, progress, smoothstep, hash01, seeded } from '../../core/util.js';
import { restingLogoRect } from './clips.js';
export { restingLogoRect };

const TAU = Math.PI * 2;
const G = CI.segments;

/* ------------------------------------------------------------------ */
/* Shot 1 — Blue holographic point-cloud, HUD rings and orb (0–3.6 s)  */
/* ------------------------------------------------------------------ */
export function drawHologram(g, t, V, A) {
  const { w, h, u } = V;
  const [s0, s1] = G.hologram;
  if (t < s0 || t > s1) return;

  // Background: deep navy with a faint grid.
  const bg = g.createRadialGradient(w * 0.55, h * 0.45, 0, w * 0.55, h * 0.45, Math.max(w, h) * 0.8);
  bg.addColorStop(0, '#0a2346');
  bg.addColorStop(1, '#030914');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  drawGrid(g, w, h, 46 * u, 'rgba(70,140,220,0.07)');

  // Camera flies into the orb at the end of the shot.
  const orb = { x: w * (V.portrait ? 0.62 : 0.7), y: h * 0.45 };
  const zk = ease.inCubic(progress(t, G.orbZoom[0], G.orbZoom[1]));
  const zoom = Math.exp(zk * 3.2);
  g.save();
  g.translate(orb.x, orb.y);
  g.scale(zoom, zoom);
  g.translate(-orb.x, -orb.y);

  // Point cloud of the REAL portrait, rotated slightly in 3D. Drawn twice: a low-res
  // copy (scaled up = soft holographic bloom) and crisp points on top.
  const pts = A.cloud;
  const headH = h * (V.portrait ? 0.72 : 1.25);
  const pw = headH * (PC.width / PC.height);
  const cx = w * (V.portrait ? 0.46 : 0.34), cy = h * (V.portrait ? 0.3 : 0.36);
  const rot = -0.5 + t * 0.08;
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const appear = smoothstep(0, 0.9, t);
  const glow = A.glowCanvas;
  const gg = glow.getContext('2d');
  const gs = glow.width / w;
  gg.setTransform(1, 0, 0, 1, 0, 0);
  gg.clearRect(0, 0, glow.width, glow.height);
  gg.globalCompositeOperation = 'lighter';
  g.globalCompositeOperation = 'lighter';
  const ps = Math.max(1.2, 2.1 * u);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.n > appear) continue;
    const x0 = (p.u - 0.5) * pw;
    const y0 = (p.v - 0.25) * headH;
    const z0 = (p.lum - 0.45) * pw * 0.35 + (p.n - 0.5) * pw * 0.05;
    const x = x0 * cr + z0 * sr;
    const z = -x0 * sr + z0 * cr;
    const persp = 1 / (1 - z / (pw * 3));
    const shimmer = Math.sin(t * 5 + i) * 1.2 * u;
    const px = cx + x * persp + shimmer;
    const py = cy + y0 * persp;
    const a = (0.22 + p.lum * 0.75) * (0.7 + 0.3 * Math.sin(t * 2 + p.n * 20));
    const col = `rgba(${50 + p.lum * 120},${160 + p.lum * 80},255,`;
    g.fillStyle = col + (a * 0.8).toFixed(3) + ')';
    g.fillRect(px, py, ps, ps);
    gg.fillStyle = col + (a * 0.5).toFixed(3) + ')';
    gg.fillRect(px * gs - 1.5, py * gs - 1.5, 3.5, 3.5);
  }
  g.drawImage(glow, 0, 0, w, h);

  // HUD ring assembly between the face and the orb.
  const hud = { x: lerp(cx + pw * 0.2, orb.x, 0.42), y: orb.y + h * 0.01 };
  const ringsIn = smoothstep(0.5, 1.6, t);
  const ab = t > 2.5 && t < 2.95 ? 3 * u : 0; // brief chromatic aberration, as in the reference
  const ringSet = [0.08, 0.12, 0.16, 0.21, 0.27];
  for (const pass of ab ? ['rgba(255,60,90,0.5)', 'rgba(60,120,255,0.5)', null] : [null]) {
    g.save();
    if (pass) g.translate(pass.startsWith('rgba(255') ? ab : -ab, 0);
    ringSet.forEach((rr, k) => {
      const R = rr * h * ringsIn;
      const tilt = 0.6 + 0.22 * Math.sin(t * 0.8 + k);
      g.strokeStyle = pass || `rgba(${120 + k * 20},230,255,${0.75 - k * 0.08})`;
      g.lineWidth = Math.max(1, (k % 2 ? 1.2 : 2.2) * u);
      g.setLineDash(k % 2 ? [6 * u, 5 * u] : []);
      g.beginPath();
      g.ellipse(hud.x + k * 18 * u, hud.y, R * tilt, R, 0, t * (0.4 + k * 0.15), t * (0.4 + k * 0.15) + TAU * 0.92);
      g.stroke();
    });
    g.setLineDash([]);
    // Vertical "spine" ring with ticks next to the orb.
    const spX = orb.x + h * 0.02, spR = h * 0.24 * ringsIn;
    g.strokeStyle = pass || 'rgba(170,240,255,0.65)';
    g.lineWidth = Math.max(1, 2 * u);
    g.beginPath(); g.ellipse(spX, orb.y, spR * 0.12, spR, 0, 0, TAU); g.stroke();
    for (let k = 0; k < 30; k++) {
      const yy = orb.y - spR + (k / 29) * spR * 2;
      g.beginPath(); g.moveTo(spX - spR * 0.12, yy); g.lineTo(spX - spR * 0.12 + 7 * u, yy); g.stroke();
    }
    g.restore();
  }

  // Connector line face → orb, and the glowing orb.
  const face = { x: cx + pw * 0.04, y: cy - headH * 0.02 };
  const lineK = smoothstep(0.9, 1.6, t);
  g.strokeStyle = 'rgba(120,255,240,0.85)';
  g.lineWidth = Math.max(1, 1.6 * u);
  g.beginPath(); g.moveTo(face.x, face.y); g.lineTo(lerp(face.x, orb.x, lineK), lerp(face.y, orb.y, lineK)); g.stroke();
  const orbR = h * 0.055 * smoothstep(1.2, 1.9, t);
  if (orbR > 0) {
    const og = g.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orbR * 2.4);
    og.addColorStop(0, 'rgba(220,255,255,1)');
    og.addColorStop(0.35, 'rgba(60,240,255,0.95)');
    og.addColorStop(1, 'rgba(20,120,200,0)');
    g.fillStyle = og;
    g.beginPath(); g.arc(orb.x, orb.y, orbR * 2.4, 0, TAU); g.fill();
  }
  // Blinking red markers.
  g.fillStyle = theme.red;
  for (let k = 0; k < 6; k++) {
    if (hash01(Math.floor(t * 6), k) > 0.55) continue;
    const a = k * 1.1 + 0.4;
    g.beginPath(); g.arc(hud.x + Math.cos(a) * h * 0.12, hud.y + Math.sin(a) * h * 0.12, 2.6 * u, 0, TAU); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  g.restore();

  // Flash into the orb, then fall to dark navy.
  const flash = smoothstep(G.orbZoom[1] - 0.45, G.orbZoom[1] - 0.15, t) * (1 - smoothstep(G.orbZoom[1] - 0.15, G.orbZoom[1], t));
  if (flash > 0) { g.fillStyle = `rgba(150,245,255,${flash * 0.85})`; g.fillRect(0, 0, w, h); }
  if (t > G.orbZoom[1] - 0.15) { g.fillStyle = `rgba(4,12,26,${smoothstep(G.orbZoom[1] - 0.15, G.orbZoom[1], t)})`; g.fillRect(0, 0, w, h); }
}

/* ------------------------------------------------------------------ */
/* Shot 2 — Identification scan + targeting (4.0–6.8 s)                */
/* ------------------------------------------------------------------ */
export function drawScan(g, t, V, A) {
  const { w, h, u } = V;
  const [s0, s1] = G.scan;
  if (t < G.gap[0] || t > s1 + 0.15) return;
  // 1) Deep background with a volumetric haze behind the subject.
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0a2748');
  bg.addColorStop(1, '#050f1f');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  if (t < s0) { g.fillStyle = `rgba(3,9,20,${1 - progress(t, G.gap[0], s0)})`; g.fillRect(0, 0, w, h); return; }
  const lt = t - s0;
  const shot = progress(t, s0, s1);
  const push = 1 + 0.06 * ease.inOutSine(shot); // slow camera push-in across the shot
  g.save();
  g.translate(w / 2, h * 0.55); g.scale(push, push); g.translate(-w / 2, -h * 0.55);
  const haze = g.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.max(w, h) * 0.45);
  haze.addColorStop(0, 'rgba(70,170,255,0.22)');
  haze.addColorStop(1, 'rgba(70,170,255,0)');
  g.fillStyle = haze;
  g.fillRect(0, 0, w, h);
  drawGrid(g, w, h, 46 * u, 'rgba(110,170,240,0.05)');

  const S = A.sil;
  const targetK = smoothstep(G.target[0], G.target[0] + 0.35, t);
  const subjH = h * lerp(V.portrait ? 0.62 : 0.74, 0.42, targetK);
  const subjW = S ? subjH * (S.w / S.h) : 0;
  const sx = w / 2 - subjW / 2, sy = lerp(h * 0.16, h * 0.3, targetK);
  const fade = 1 - targetK;

  // 2) Perspective floor with a rotating elliptical scan ring at the subject's base.
  const hz = h * 0.64;
  g.strokeStyle = 'rgba(120,180,255,0.1)';
  g.lineWidth = 1;
  for (let i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(w / 2 + i * w * 0.012, hz); g.lineTo(w / 2 + i * w * 0.12, h); g.stroke(); }
  for (let k = 1; k < 10; k++) { const y = hz + (h - hz) * Math.pow(k / 9, 1.8); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const ringY = sy + subjH * 0.98, ringR = subjW * 0.62;
  g.save();
  g.translate(w / 2, ringY); g.scale(1, 0.22);
  g.strokeStyle = `rgba(90,220,255,${0.55 * fade})`;
  g.lineWidth = 2 * u / 0.22 * 0.35;
  for (let k = 0; k < 3; k++) { const a0 = lt * 0.9 + k * 2.1; g.beginPath(); g.arc(0, 0, ringR, a0, a0 + 1.4); g.stroke(); }
  g.strokeStyle = `rgba(90,220,255,${0.2 * fade})`;
  g.beginPath(); g.arc(0, 0, ringR * 1.18, 0, TAU); g.stroke();
  g.restore();

  // 3) Light shafts from above, with drifting dust motes.
  const beam = smoothstep(0.35, 0.85, lt) * (1 - smoothstep(1.9, 2.3, lt));
  if (beam > 0) {
    g.globalCompositeOperation = 'lighter';
    for (const [bx, bw] of [[0.44, 0.05], [0.5, 0.07], [0.565, 0.04]]) {
      // soft-edged volumetric shaft: horizontal falloff × vertical falloff
      const gx = g.createLinearGradient(w * (bx - bw), 0, w * (bx + bw), 0);
      gx.addColorStop(0, 'rgba(80,235,230,0)');
      gx.addColorStop(0.5, `rgba(120,245,240,${0.42 * beam})`);
      gx.addColorStop(1, 'rgba(80,235,230,0)');
      g.fillStyle = gx;
      g.save();
      g.beginPath(); g.moveTo(w * (bx - bw * 0.35), 0); g.lineTo(w * (bx + bw * 0.35), 0); g.lineTo(w * (bx + bw), h * 0.72); g.lineTo(w * (bx - bw), h * 0.72); g.closePath();
      g.clip();
      g.fillRect(w * (bx - bw), 0, w * bw * 2, h * 0.72);
      const gy = g.createLinearGradient(0, 0, 0, h * 0.72);
      gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(1, 'rgba(5,15,31,0.9)');
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = gy; g.fillRect(w * (bx - bw), 0, w * bw * 2, h * 0.72);
      g.globalCompositeOperation = 'lighter';
      g.restore();
    }
    g.fillStyle = `rgba(200,245,255,${0.55 * beam})`;
    for (let i = 0; i < 40; i++) {
      const x = w * (0.42 + hash01(i, 3) * 0.16), y = ((hash01(i, 4) + lt * (0.03 + hash01(i, 5) * 0.05)) % 1) * h * 0.7;
      g.fillRect(x, y, 1.6 * u, 1.6 * u);
    }
    g.globalCompositeOperation = 'source-over';
  }

  if (S) {
    // 4) Far echo passes (soft, behind the subject).
    for (const [dx, a] of [[-0.17, 0.18], [0.17, 0.18]]) {
      g.globalAlpha = a * smoothstep(0.2, 0.7, lt) * fade;
      g.drawImage(S.glow, sx + dx * w, sy + h * 0.03, subjW * 0.9, subjH * 0.9);
    }
    g.globalAlpha = 1;
    // 5) Subject: rim glow, wireframe, scan-bar fill.
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.55 * smoothstep(0.2, 0.9, lt);
    g.drawImage(S.glow, sx, sy, subjW, subjH);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    const scanY = lerp(sy, sy + subjH, ease.inOutSine(progress(lt, 0.3, 1.6)));
    g.drawImage(S.lines, sx, sy, subjW, subjH);
    g.save();
    g.beginPath();
    for (let y = sy; y < scanY; y += 7 * u) g.rect(sx, y, subjW, 3.5 * u);
    g.clip();
    g.globalAlpha = 0.85;
    g.drawImage(S.solid, sx, sy, subjW, subjH);
    g.restore();
    g.globalAlpha = 1;
    // Luminous body: bloom + a drifting point cloud of the same subject (volumetric feel).
    g.globalCompositeOperation = 'lighter';
    const lum = smoothstep(0.5, 1.4, lt) * fade;
    g.globalAlpha = 0.6 * lum;
    g.drawImage(S.glow, sx, sy, subjW, subjH);
    if (A.cloud && lum > 0) {
      g.fillStyle = `rgba(200,240,255,${0.5 * lum})`;
      const n = Math.min(A.cloud.length, 2600);
      for (let i = 0; i < n; i++) {
        const p = A.cloud[i];
        const drift = (hash01(i, 7) - 0.5) * 0.06 * (1 + Math.sin(lt * 1.3 + i));
        const x = sx + (p.u + drift * 0.3) * subjW, y = sy + (p.v + drift * 0.15) * subjH;
        const sz = (0.6 + p.lum * 1.4) * u;
        g.fillRect(x, y, sz, sz);
      }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    if (lt < 1.7) {
      const sl = g.createLinearGradient(0, scanY - 30 * u, 0, scanY);
      sl.addColorStop(0, 'rgba(120,240,255,0)'); sl.addColorStop(1, 'rgba(160,250,255,0.5)');
      g.fillStyle = sl; g.fillRect(sx - 24 * u, scanY - 30 * u, subjW + 48 * u, 30 * u);
      g.fillStyle = 'rgba(190,250,255,0.95)'; g.fillRect(sx - 24 * u, scanY, subjW + 48 * u, 2 * u);
    }
    // Face mesh (biometric points) once the scan has passed the head.
    const meshOn = smoothstep(0.8, 1.2, lt) * fade;
    if (meshOn > 0 && S.mesh) {
      const P = (q) => [sx + q[0] * subjW, sy + q[1] * subjH];
      g.strokeStyle = `rgba(140,240,255,${0.35 * meshOn})`;
      g.lineWidth = Math.max(0.6, 0.8 * u);
      g.beginPath();
      for (const [i, j] of S.mesh.links) { const a = P(S.mesh.pts[i]), b = P(S.mesh.pts[j]); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
      g.stroke();
      g.fillStyle = `rgba(210,255,255,${0.8 * meshOn})`;
      for (const q of S.mesh.pts) { const a = P(q); g.fillRect(a[0] - 1.2 * u, a[1] - 1.2 * u, 2.4 * u, 2.4 * u); }
    }
  }
  g.restore(); // end of camera push

  // 6) Foreground HUD (no push, so it reads as closer to the lens).
  g.font = `${Math.max(10, 12 * u)}px "Share Tech Mono", monospace`;
  g.fillStyle = 'rgba(170,205,255,0.6)';
  const f = Math.floor(t * 24);
  g.fillText(`11:54:${String(16 + Math.floor(lt)).padStart(2, '0')}:${String(f % 24).padStart(2, '0')}`, w * 0.08, h * 0.058);
  g.strokeStyle = 'rgba(150,200,255,0.3)';
  g.strokeRect(w * 0.06, h * 0.035, w * 0.88, h * 0.034);
  for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(170,205,255,0.4)'; g.fillText(hexLine(k + 3), w * 0.03, h * (0.6 + k * 0.034)); }
  if (A.collage) {
    const pa = smoothstep(0.1, 0.5, lt) * fade;
    g.globalAlpha = 0.6 * pa;
    if (A.collage.grid) g.drawImage(A.collage.grid, w * 0.81, h * 0.2, w * 0.14, w * 0.12);
    g.globalAlpha = 1;
  }
  // Corner brackets framing the subject.
  if (S) {
    const bx0 = sx - 30 * u, by0 = sy - 20 * u, bx1 = sx + subjW + 30 * u, by1 = sy + subjH, L = 26 * u;
    g.strokeStyle = `rgba(200,240,255,${0.7 * smoothstep(0.2, 0.6, lt) * fade})`;
    g.lineWidth = Math.max(1, 1.6 * u);
    g.beginPath();
    g.moveTo(bx0, by0 + L); g.lineTo(bx0, by0); g.lineTo(bx0 + L, by0);
    g.moveTo(bx1 - L, by0); g.lineTo(bx1, by0); g.lineTo(bx1, by0 + L);
    g.moveTo(bx0, by1 - L); g.lineTo(bx0, by1); g.lineTo(bx0 + L, by1);
    g.moveTo(bx1 - L, by1); g.lineTo(bx1, by1); g.lineTo(bx1, by1 - L);
    g.stroke();
  }
  // Callout labels with leader lines and match readouts.
  if (S) {
    const anchors = [[0.47, 0.17], [0.58, 0.23], [0.55, 0.62], [0.3, 0.45]];
    const spots = V.portrait ? [[0.2, 0.12], [0.8, 0.2], [0.78, 0.7], [0.2, 0.6]] : [[0.16, 0.2], [0.8, 0.28], [0.8, 0.62], [0.14, 0.55]];
    CI.scanLabels.forEach((txt, k) => {
      const on = smoothstep(0.55 + k * 0.22, 0.8 + k * 0.22, lt) * fade;
      if (on <= 0) return;
      const ax = sx + anchors[k][0] * subjW, ay = sy + anchors[k][1] * subjH;
      const lx = w * spots[k][0], ly = h * spots[k][1];
      g.globalAlpha = on;
      g.strokeStyle = 'rgba(230,240,255,0.75)';
      g.lineWidth = Math.max(1, u);
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(lx, ly); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ax, ay, 3 * u, 0, TAU); g.fill();
      g.font = `${Math.max(11, 15 * u)}px "Share Tech Mono", monospace`;
      const tw = g.measureText(txt).width + 18 * u;
      g.fillStyle = 'rgba(240,246,255,0.95)';
      g.fillRect(lx - tw / 2, ly - 13 * u, tw, 25 * u);
      g.fillStyle = '#0b1a33';
      g.fillText(txt, lx - tw / 2 + 9 * u, ly + 5 * u);
      g.fillStyle = '#2a7cff';
      g.fillRect(lx + tw / 2 - 26 * u, ly - 22 * u, 26 * u, 7 * u);
      g.fillStyle = 'rgba(190,215,255,0.75)';
      g.font = `${Math.max(9, 11 * u)}px "Share Tech Mono", monospace`;
      g.fillText(`MATCH ${(82 + 4 * k + hash01(k, f >> 3) * 6).toFixed(1)}%`, lx - tw / 2, ly + 28 * u);
      g.globalAlpha = 1;
    });
  }

  // 7) Red targeting circle with running timecode.
  if (targetK > 0 && S) {
    const cxT = w / 2, cyT = sy + subjH * 0.5, R = Math.min(w, h) * 0.3;
    g.strokeStyle = `rgba(232,32,58,${0.85 * targetK})`;
    g.lineWidth = Math.max(1, 1.5 * u);
    g.beginPath(); g.arc(cxT, cyT, R, -Math.PI / 2, -Math.PI / 2 + TAU * targetK); g.stroke();
    const frames = Math.floor(t * 24);
    const tc = `00:00:${String(Math.floor(t)).padStart(2, '0')}:${String(frames % 24).padStart(2, '0')}`;
    g.font = `${Math.max(12, 16 * u)}px "Share Tech Mono", monospace`;
    const tw = g.measureText(tc).width + 14 * u;
    g.fillStyle = `rgba(0,0,0,${0.85 * targetK})`;
    g.fillRect(cxT - tw / 2, cyT - 13 * u, tw, 26 * u);
    g.fillStyle = `rgba(255,255,255,${targetK})`;
    g.fillText(tc, cxT - tw / 2 + 7 * u, cyT + 6 * u);
    g.fillStyle = `rgba(0,0,0,${targetK})`;
    g.beginPath(); g.moveTo(cxT + R + 4 * u, cyT); g.lineTo(cxT + R + 22 * u, cyT - 12 * u); g.lineTo(cxT + R + 22 * u, cyT + 12 * u); g.fill();
  }
  // 8) Gentle vignette for depth, then the cut to static.
  const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,4,12,0.55)');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);
  const out = smoothstep(s1 - 0.12, s1 + 0.15, t);
  if (out > 0) { g.fillStyle = `rgba(2,6,16,${out})`; g.fillRect(0, 0, w, h); }
}

function hexLine(k) {
  let s = '';
  for (let i = 0; i < 6; i++) s += Math.floor(hash01(k, i) * 65535).toString(16).padStart(4, '0') + ' ';
  return s.toUpperCase();
}

/* ------------------------------------------------------------------ */
/* Shot 3 — Glitch collage and name reveal (6.7–9.2 s)                 */
/* ------------------------------------------------------------------ */
export function drawGlitch(g, t, V, A) {
  const { w, h, u } = V;
  const [s0, s1] = G.glitch;
  if (t < s0 || t > G.energy[0] + 0.9) return;
  const lt = t - s0;
  const collapse = ease.inCubic(progress(t, s1 - 0.35, G.energy[0] + 0.8)); // shrinks into the vortex

  g.fillStyle = '#081a33';
  g.fillRect(0, 0, w, h);

  // Blue grid portrait backdrop (the real portrait, re-graded).
  if (A.blue && collapse < 1) {
    const bw = V.portrait ? w * 1.7 : w * 1.05;
    const bh = bw * (A.blue.height / A.blue.width);
    g.globalAlpha = 0.6 * (1 - collapse);
    g.drawImage(A.blue, w / 2 - bw / 2, -bh * 0.2, bw, bh);
    g.globalAlpha = 1;
    const vg = g.createLinearGradient(0, 0, w, 0);
    vg.addColorStop(0, 'rgba(2,6,16,0.85)'); vg.addColorStop(0.25, 'rgba(2,6,16,0.2)');
    vg.addColorStop(0.75, 'rgba(2,6,16,0.2)'); vg.addColorStop(1, 'rgba(2,6,16,0.85)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
  }

  g.save();
  g.translate(w / 2, h * 0.62);
  g.rotate(collapse * 0.9);
  g.scale(1 - collapse * 0.92, 1 - collapse * 0.92);
  g.translate(-w / 2, -h * 0.62);

  // Collage: a mostly stable layout; only a few blocks swap per cut (controlled glitching).
  const cut = Math.floor(lt * 8);
  const rand = seeded(31);
  const band = { x: w * (V.portrait ? 0.02 : 0.2), y: h * 0.42, w: w * (V.portrait ? 0.96 : 0.62), h: h * 0.5 };
  g.fillStyle = 'rgba(0,0,0,0.85)';
  g.fillRect(band.x, band.y - band.h * 0.18, band.w * 1.02, band.h * 0.95);
  // Technical collage plates from the original AE render (map, glitch grid, x-ray/skull strip).
  const T = A.collage;
  if (T) {
    const jit = (k) => (hash01(k, cut) > 0.88 ? (hash01(k + 5, cut) - 0.5) * 18 * u : 0);
    const appear = smoothstep(0, 0.25, lt);
    g.globalAlpha = appear;
    if (T.strip) { const sw = band.w * 1.05, sh = sw * T.strip.height / T.strip.width; g.drawImage(T.strip, band.x - band.w * 0.02 + jit(1), band.y + band.h * 0.42, sw, sh); }
    if (T.map) { const mw = band.w * 0.34; g.globalAlpha = 0.75 * appear; g.drawImage(T.map, band.x + band.w * 0.78 + jit(2), band.y - band.h * 0.75, mw, mw * T.map.height / T.map.width); }
    if (T.grid) { const gw = band.w * 0.2; g.globalAlpha = 0.85 * appear; g.drawImage(T.grid, band.x - band.w * 0.08 + jit(3), band.y + band.h * 0.05, gw, gw * T.grid.height / T.grid.width); }
    if (T.noise) { const nw = band.w * 0.14; g.globalAlpha = 0.8 * appear; g.drawImage(T.noise, band.x + band.w * 0.12 + jit(4), band.y - band.h * 0.1, nw, nw * T.noise.height / T.noise.width); }
    g.globalAlpha = 1;
  }
  for (let k = 0; k < (A.collage ? 14 : 34); k++) {
    const bx = band.x + rand() * band.w * 0.85, by = band.y + rand() * band.h * 0.85;
    const bw = band.w * (0.06 + rand() * 0.2), bh = band.h * (0.08 + rand() * 0.28);
    const tile = A.tiles[(k + (hash01(k, cut) > 0.85 ? cut : 0)) % A.tiles.length];
    const jx = hash01(k, cut * 3) > 0.9 ? (hash01(k, cut) - 0.5) * 30 * u : 0;
    const appear = smoothstep(0, 0.3, lt - rand() * 0.25);
    if (appear <= 0) continue;
    g.globalAlpha = 0.9 * appear;
    g.drawImage(tile, bx + jx, by, bw, bh);
  }
  g.globalAlpha = 1;

  // Binary readout.
  g.font = `${Math.max(10, 14 * u)}px "Share Tech Mono", monospace`;
  g.fillStyle = 'rgba(230,240,255,0.85)';
  for (let r = 0; r < 4; r++) {
    let s = '';
    for (let c = 0; c < 4; c++) s += (hash01(r * 7 + c, Math.floor(lt * 6)) > 0.5 ? '1' : '0') + '   ';
    g.fillText(s, band.x + band.w * 0.68, h * (0.3 + r * 0.035));
  }

  // Name plates.
  const fs = Math.min(w * (V.portrait ? 0.115 : 0.06), h * 0.09);
  const plate = (txt, x, y, on, red) => {
    if (on <= 0) return;
    g.font = `italic 900 ${fs}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
    const tw = g.measureText(txt).width;
    const pw = tw + fs * 0.7, ph = fs * 1.15;
    const sw = pw * ease.outExpo(on);
    g.save();
    g.beginPath(); g.rect(x, y, sw, ph); g.clip();
    g.fillStyle = red ? theme.red : '#f4f4f4';
    g.fillRect(x, y, pw, ph);
    g.strokeStyle = red ? 'rgba(120,0,20,0.35)' : 'rgba(0,0,0,0.16)'; // lighter hatching: text first
    g.lineWidth = 2 * u;
    for (let k = -ph; k < pw + ph; k += 9 * u) { g.beginPath(); g.moveTo(x + k, y + ph); g.lineTo(x + k + ph, y); g.stroke(); }
    g.fillStyle = red ? '#ffffff' : '#050505';
    g.shadowColor = red ? 'rgba(80,0,10,0.6)' : 'rgba(255,255,255,0.5)';
    g.shadowBlur = 0; g.shadowOffsetY = Math.max(1, fs * 0.03);
    g.fillText(txt, x + fs * 0.35, y + ph * 0.8);
    g.shadowColor = 'transparent'; g.shadowOffsetY = 0;
    g.restore();
    return { pw, ph };
  };
  const nx = w / 2 - fs * 3.2, ny = h * 0.5;
  // Dark backing panel behind the name plates so they read clearly over the collage.
  const panelOn = smoothstep(G.nameFirst - 0.1, G.nameFirst + 0.15, t);
  if (panelOn > 0) {
    g.fillStyle = `rgba(0,0,0,${0.78 * panelOn})`;
    g.fillRect(nx - fs * 0.5, ny - fs * 0.35, fs * 7.4, fs * 3.05);
    g.strokeStyle = `rgba(255,255,255,${0.18 * panelOn})`;
    g.lineWidth = 1;
    g.strokeRect(nx - fs * 0.5, ny - fs * 0.35, fs * 7.4, fs * 3.05);
  }
  const onA = progress(t, G.nameFirst, G.nameFirst + 0.25);
  const onB = progress(t, CI.segments.nameSurname, CI.segments.nameSurname + 0.25);
  // Short, controlled duplicate flashes (two frames each).
  const dup = t > CI.segments.nameFirst + 0.42 && t < CI.segments.nameFirst + 0.46; // one brief echo only
  if (dup) plate(CI.firstName, nx + fs * 0.4, ny + fs * 0.55, 1, false);
  plate(CI.firstName, nx, ny, onA, false);
  plate(CI.surname, nx + fs * 1.9, ny + fs * 1.45, onB, true);
  // Corner markers.
  const box = { x: nx - fs * 0.6, y: ny - fs * 0.5, w: fs * 7.2, h: fs * 3.4 };
  if (onA > 0.5) {
    for (const [cx, cy, red] of [[box.x, box.y, 1], [box.x + box.w, box.y, 1], [box.x, box.y + box.h, 0], [box.x + box.w, box.y + box.h, 0]]) {
      const s = fs * 0.32;
      g.fillStyle = red ? theme.red : '#fff';
      g.fillRect(cx - s / 2, cy - s / 2, s, s);
      g.strokeStyle = red ? '#fff' : '#000';
      g.lineWidth = 1.5 * u;
      g.beginPath(); g.moveTo(cx - s / 2, cy + s / 2); g.lineTo(cx + s / 2, cy - s / 2); g.stroke();
    }
  }
  g.restore();
}

/* ------------------------------------------------------------------ */
/* Shot 4 — Red / cyan energy vortex (9.1–12.1 s)                      */
/* ------------------------------------------------------------------ */
export function drawEnergy(g, t, V, A, { bgOnly = false } = {}) {
  const { w, h, u } = V;
  const [s0, s1] = G.energy;
  if (t < s0 || t > G.flash[1]) return;
  const lt = t - s0;
  const k = progress(t, s0, s1);
  // Background only after the glitch collage has collapsed.
  const bgOn = smoothstep(s0, s0 + 0.5, t);
  const bg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
  bg.addColorStop(0, `rgba(60,20,40,${bgOn})`);
  bg.addColorStop(0.5, `rgba(14,22,44,${bgOn})`);
  bg.addColorStop(1, `rgba(4,8,18,${bgOn})`);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  if (bgOnly) return; // the vortex clip provides the energy itself

  g.globalCompositeOperation = 'lighter';
  const R0 = Math.hypot(w, h) * 0.55;
  const tendrils = A.tendrils;
  g.lineWidth = Math.max(1.2, 2.2 * u);
  const fadeIn = smoothstep(s0, s0 + 0.6, t);
  for (let i = 0; i < tendrils.length; i++) {
    const p = tendrils[i];
    const shrink = 1 - 0.92 * ease.inCubic(clamp(k * p.speed));
    const R = R0 * p.r * shrink;
    const th = p.a + lt * p.w * (1.4 + (1 - shrink) * 3);
    const th0 = th - 0.18 - (1 - shrink) * 0.3;
    const wob = Math.sin(lt * 3 + p.a * 5) * 0.08;
    g.strokeStyle = p.red ? `rgba(255,55,80,${0.4 * fadeIn})` : `rgba(40,210,230,${0.34 * fadeIn})`;
    g.beginPath();
    g.moveTo(w / 2 + Math.cos(th0) * R * (1 + wob), h / 2 + Math.sin(th0) * R * 0.75);
    g.quadraticCurveTo(
      w / 2 + Math.cos((th + th0) / 2) * R * 1.08, h / 2 + Math.sin((th + th0) / 2) * R * 0.82,
      w / 2 + Math.cos(th) * R, h / 2 + Math.sin(th) * R * 0.75);
    g.stroke();
  }
  // Coloured smoke lobes rotating into the centre.
  for (let i = 0; i < 10; i++) {
    const ang = i * 0.63 + lt * (0.5 + hash01(i, 8) * 0.6);
    const rad = R0 * (0.15 + hash01(i, 9) * 0.35) * (1 - 0.8 * ease.inCubic(k));
    const x = w / 2 + Math.cos(ang) * rad, y = h / 2 + Math.sin(ang) * rad * 0.7;
    const rr = h * (0.18 + hash01(i, 10) * 0.2) * (1 - 0.6 * k);
    const sg = g.createRadialGradient(x, y, 0, x, y, rr);
    sg.addColorStop(0, i % 2 ? `rgba(230,40,70,${0.22 * fadeIn})` : `rgba(30,170,200,${0.18 * fadeIn})`);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sg;
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  // Bright converging core.
  const core = smoothstep(0.55, 1, k);
  if (core > 0) {
    const cg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.25 * (1 - core * 0.5));
    cg.addColorStop(0, `rgba(255,255,255,${0.7 * core})`);
    cg.addColorStop(0.3, `rgba(120,220,255,${0.35 * core})`);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cg;
    g.fillRect(0, 0, w, h);
  }
  g.globalCompositeOperation = 'source-over';
  // Rising smoke towards the end.
  const smoke = smoothstep(10.6, 11.8, t);
  if (smoke > 0) {
    for (let i = 0; i < 14; i++) {
      const sx = w / 2 + (hash01(i, 1) - 0.5) * w * 0.3;
      const sy = h * (0.6 - (lt - 1.5) * 0.08 * (0.5 + hash01(i, 2))) - hash01(i, 3) * h * 0.3;
      const r = h * (0.08 + hash01(i, 4) * 0.12);
      const sg = g.createRadialGradient(sx, sy, 0, sx, sy, r);
      sg.addColorStop(0, `rgba(190,200,215,${0.12 * smoke})`);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sg;
      g.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
  }
}

export function makeTendrils(n) {
  const rand = seeded(808);
  return Array.from({ length: n }, () => ({
    r: 0.08 + Math.pow(rand(), 1.1) * 0.8,
    a: rand() * TAU,
    w: 0.4 + rand() * 1.1,
    red: rand() < 0.5,
    speed: 0.8 + rand() * 0.5,
  }));
}

/* ------------------------------------------------------------------ */
/* Shot 5 — White flash, logo resolves out of smoke, rests on dot grid  */
/* ------------------------------------------------------------------ */
export function drawNavyGrid(g, V, amount, dots) {
  const { w, h } = V;
  if (amount <= 0) return;
  g.globalAlpha = amount;
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#05080d');
  bg.addColorStop(1, '#0b1626');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const light = g.createRadialGradient(w * 0.9, 0, 0, w * 0.9, 0, Math.max(w, h) * 0.75);
  light.addColorStop(0, 'rgba(40,110,190,0.4)');
  light.addColorStop(1, 'rgba(40,110,190,0)');
  g.fillStyle = light;
  g.fillRect(0, 0, w, h);
  if (dots) { g.fillStyle = dots; g.fillRect(0, 0, w, h); }
  g.globalAlpha = 1;
}

export function drawLogoResolve(g, t, V, A, { drawLogo = true, bgOnly = false } = {}) {
  const { w, h, u } = V;
  if (t < G.flash[0]) return;
  const L = A.logo;
  const rest = restingLogoRect(V);

  // Background: black → navy dot grid.
  g.fillStyle = '#000';
  if (t < G.hold[0] + 0.6) g.fillRect(0, 0, w, h);
  drawNavyGrid(g, V, smoothstep(G.resolve[1] - 0.6, G.hold[0] + 0.6, t), A.dots);

  if (bgOnly) return; // the smoke clip provides flash, smoke and the resolving logo
  const k = ease.outCubic(progress(t, G.flash[0], G.resolve[1]));
  const scale = lerp(2.3, 1, k);
  const white = 1 - smoothstep(G.flash[1], G.resolve[0] + 1.3, t);
  const lw = rest.w * scale, lh = rest.h * scale;
  const lx = w / 2 - lw / 2, ly = rest.y + rest.h / 2 - lh / 2;

  // Smoke and particle burst around the logo.
  const burst = progress(t, G.resolve[0], G.resolve[1] + 0.4);
  if (burst > 0 && burst < 1 && L) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < L.pts.length; i++) {
      const p = L.pts[i];
      const n = hash01(i, 5);
      const out = 0.25 + ease.outCubic(burst) * (0.25 + n * 0.8);
      const x = w / 2 + p[0] * rest.w * (1 + out * 1.8);
      const y = rest.y + rest.h / 2 + p[1] * rest.h * (1 + out * 1.8);
      const a = (1 - burst) * (n > 0.7 ? 0.6 : 0.35);
      if (n > 0.62) {
        const r = (14 + n * 40) * u * (0.4 + burst);
        const sg = g.createRadialGradient(x, y, 0, x, y, r);
        sg.addColorStop(0, `rgba(210,220,235,${a * 0.5})`);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = sg;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      } else {
        g.fillStyle = `rgba(90,150,230,${Math.min(1, a * 2)})`;
        g.fillRect(x, y, 2.4 * u, 2.4 * u);
      }
    }
    g.globalCompositeOperation = 'source-over';
  }

  if (L && drawLogo) {
    g.drawImage(L.img, lx, ly, lw, lh);
    if (white > 0) { g.globalAlpha = white; g.drawImage(L.white, lx, ly, lw, lh); g.globalAlpha = 1; }
  }

  // The flash itself.
  const fl = smoothstep(G.flash[0], G.flash[0] + 0.08, t) * (1 - smoothstep(G.flash[0] + 0.1, G.flash[1] + 0.2, t));
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${0.75 * fl})`; g.fillRect(0, 0, w, h); }
}

/* ------------------------------------------------------------------ */
function drawGrid(g, w, h, step, color) {
  g.strokeStyle = color;
  g.lineWidth = 1;
  g.beginPath();
  for (let x = (w / 2) % step; x < w; x += step) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, h); }
  for (let y = (h / 2) % step; y < h; y += step) { g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); }
  g.stroke();
}
