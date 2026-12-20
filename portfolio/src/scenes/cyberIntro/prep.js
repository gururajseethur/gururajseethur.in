/**
 * One-time preparation for the cybersecurity intro: everything expensive is computed once
 * from the REAL portrait and logo (point cloud, silhouette, blue grid portrait, glitch tiles),
 * so the per-frame work is just drawing.
 */
import { seeded } from '../../core/util.js';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Point cloud of the portrait (for the blue hologram). */
export function portraitPointCloud(img, count) {
  if (!img) return [];
  const sw = 180, sh = Math.round(sw * img.naturalHeight / img.naturalWidth);
  const c = makeCanvas(sw, sh);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, sw, sh);
  const d = g.getImageData(0, 0, sw, sh).data;
  const pool = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) pool.push(i);
  const rand = seeded(2024);
  const pts = [];
  for (let n = 0; n < count && pool.length; n++) {
    const i = pool[Math.floor(rand() * pool.length)];
    const px = (i / 4) % sw, py = Math.floor(i / 4 / sw);
    const lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
    pts.push({ u: (px + rand()) / sw, v: (py + rand()) / sh, lum, n: rand() });
  }
  return pts;
}

/** White line silhouette (alpha edges) + solid silhouette mask of the portrait. */
export function portraitSilhouette(img) {
  if (!img) return null;
  const sw = 520, sh = Math.round(sw * img.naturalHeight / img.naturalWidth);
  const src = makeCanvas(sw, sh);
  const g = src.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, sw, sh);
  const d = g.getImageData(0, 0, sw, sh).data;
  const lines = makeCanvas(sw, sh);
  const lg = lines.getContext('2d');
  const out = lg.createImageData(sw, sh);
  const o = out.data;
  const A = (x, y) => d[(y * sw + x) * 4 + 3];
  const L = (x, y) => { const i = (y * sw + x) * 4; return d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; };
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      if (A(x, y) < 128) continue;
      const edgeA = A(x - 1, y) < 128 || A(x + 1, y) < 128 || A(x, y - 1) < 128 || A(x, y + 1) < 128;
      // interior detail lines from luminance edges (clothing folds, face features)
      const gx = L(x + 1, y) - L(x - 1, y), gy = L(x, y + 1) - L(x, y - 1);
      const edgeL = gx * gx + gy * gy > 2600;
      if (edgeA || edgeL) {
        const k = (y * sw + x) * 4;
        o[k] = o[k + 1] = o[k + 2] = 255;
        o[k + 3] = edgeA ? 255 : 120;
      }
    }
  }
  lg.putImageData(out, 0, 0);
  // Cached glow (rim light) — blurred once here instead of every frame.
  const glow = makeCanvas(sw, sh);
  const gg = glow.getContext('2d');
  gg.filter = 'blur(6px)';
  gg.drawImage(lines, 0, 0);
  gg.filter = 'blur(2px)';
  gg.drawImage(lines, 0, 0);
  // Face mesh: points on the facial features inside the head region, linked to neighbours.
  const pts = [];
  const rr = seeded(4242);
  for (let tries = 0; tries < 6000 && pts.length < 70; tries++) {
    const x = Math.floor(sw * (0.36 + rr() * 0.28)), y = Math.floor(sh * (0.06 + rr() * 0.26));
    if (o[(y * sw + x) * 4 + 3] > 100) pts.push([x / sw, y / sh]);
  }
  const mesh = [];
  for (let i = 0; i < pts.length; i++) {
    const d = pts.map((q, j) => [Math.hypot(q[0] - pts[i][0], (q[1] - pts[i][1]) * (sh / sw)), j]).sort((a, b) => a[0] - b[0]);
    for (let k = 1; k <= 2 && k < d.length; k++) mesh.push([i, d[k][1]]);
  }
  const solid = makeCanvas(sw, sh);
  const sg = solid.getContext('2d');
  sg.drawImage(img, 0, 0, sw, sh);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = '#d8e6ff';
  sg.fillRect(0, 0, sw, sh);
  return { lines, solid, glow, mesh: { pts, links: mesh }, w: sw, h: sh };
}

/** Portrait tinted deep blue with a technical grid (glitch-scene backdrop). */
export function bluePortrait(img) {
  if (!img) return null;
  const sw = 900, sh = Math.round(sw * img.naturalHeight / img.naturalWidth);
  const c = makeCanvas(sw, sh);
  const g = c.getContext('2d');
  g.filter = 'grayscale(1) contrast(1.1) brightness(0.9)';
  g.drawImage(img, 0, 0, sw, sh);
  g.filter = 'none';
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#1652b8';
  g.fillRect(0, 0, sw, sh);
  g.globalCompositeOperation = 'source-atop';
  g.strokeStyle = 'rgba(120,190,255,0.28)';
  g.lineWidth = 1;
  for (let x = 0; x < sw; x += 14) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, sh); g.stroke(); }
  for (let y = 0; y < sh; y += 14) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(sw, y + 0.5); g.stroke(); }
  return c;
}

/** Logo variants: normal and fully white (for the over-exposed flash). */
export function logoVariants(img) {
  if (!img) return null;
  const w = img.naturalWidth, h = img.naturalHeight;
  const white = makeCanvas(w, h);
  const g = white.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  // Edge points of the logo for the smoke / particle burst.
  const s = makeCanvas(200, Math.round(200 * h / w));
  const sg = s.getContext('2d', { willReadFrequently: true });
  sg.drawImage(img, 0, 0, s.width, s.height);
  const d = sg.getImageData(0, 0, s.width, s.height).data;
  const pts = [];
  for (let y = 0; y < s.height; y += 2) for (let x = 0; x < s.width; x += 2) if (d[(y * s.width + x) * 4 + 3] > 140) pts.push([x / s.width - 0.5, y / s.height - 0.5]);
  return { img, white, aspect: h / w, pts };
}

/** Procedural texture tiles for the glitch collage (no stock imagery). */
export function glitchTiles() {
  const rand = seeded(77);
  const S = 256;
  const tiles = [];
  const mk = (fn) => { const c = makeCanvas(S, S); fn(c.getContext('2d'), S); tiles.push(c); };

  // 0 noise / static
  mk((g, s) => {
    const im = g.createImageData(s, s);
    for (let i = 0; i < im.data.length; i += 4) { const v = rand() * 255; im.data[i] = v * 0.7; im.data[i + 1] = v * 0.75; im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
  });
  // 1 scanline bars
  mk((g, s) => {
    g.fillStyle = '#0a1230'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 3) { g.fillStyle = `rgba(${140 + rand() * 100},${160 + rand() * 80},255,${0.2 + rand() * 0.6})`; g.fillRect(0, y, s * (0.3 + rand() * 0.7), 1); }
  });
  // 2 binary columns
  mk((g, s) => {
    g.fillStyle = '#050a18'; g.fillRect(0, 0, s, s);
    g.font = '14px "Share Tech Mono", monospace'; g.fillStyle = '#cfe6ff';
    for (let y = 16; y < s; y += 18) for (let x = 6; x < s; x += 22) g.fillText(rand() > 0.5 ? '1' : '0', x, y);
  });
  // 3 diagonal hatch (white)
  mk((g, s) => {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
    for (let k = -s; k < s * 2; k += 9) { g.beginPath(); g.moveTo(k, s); g.lineTo(k + s, 0); g.stroke(); }
  });
  // 4 magenta-blue gradient blocks
  mk((g, s) => {
    const gr = g.createLinearGradient(0, 0, s, s);
    gr.addColorStop(0, '#2a1bff'); gr.addColorStop(0.5, '#a12cff'); gr.addColorStop(1, '#ff4fa8');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,40,${rand() * 0.5})`; g.fillRect(rand() * s, rand() * s, rand() * 60, rand() * 20); }
  });
  // 5 network / map lines
  mk((g, s) => {
    g.fillStyle = '#060b1c'; g.fillRect(0, 0, s, s);
    const pts = Array.from({ length: 40 }, () => [rand() * s, rand() * s]);
    g.strokeStyle = 'rgba(190,170,255,0.55)'; g.lineWidth = 1;
    for (const p of pts) for (const q of pts) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 55) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
    g.fillStyle = '#e8e0ff'; for (const p of pts) g.fillRect(p[0] - 1, p[1] - 1, 2, 2);
  });
  // 6 waveform / spectrum bars
  mk((g, s) => {
    g.fillStyle = '#04121c'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 4) { const h = (0.2 + 0.8 * Math.abs(Math.sin(x * 0.05) * rand())) * s * 0.8; g.fillStyle = x % 8 ? '#29d6c8' : '#5aa8ff'; g.fillRect(x, s - h, 3, h); }
  });
  // 7 soft greyscale "scan" (abstract medical-scan feel without stock images)
  mk((g, s) => {
    g.fillStyle = '#0b0b10'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 18; i++) {
      const x = rand() * s, y = rand() * s, r = 10 + rand() * 60;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(230,220,230,${0.25 + rand() * 0.4})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  return tiles;
}

/** Repeating navy dot-grid (the cyber intro's final background — the dashboard uses the same). */
export function dotPattern(ctx) {
  const c = makeCanvas(9, 9);
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(150,190,240,0.36)';
  g.fillRect(4, 4, 1.6, 1.6);
  return ctx.createPattern(c, 'repeat');
}
