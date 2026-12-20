/**
 * EYE LAYERS — two independently animated canvases that live INSIDE the portrait layer.
 * They are positioned in the portrait's intrinsic coordinates (config/portrait.js), so they
 * scale, move and zoom together with the photo. Their pixel resolution follows the camera
 * zoom so the iris stays crisp.
 *
 * buildPhotoMaps() cuts two small maps per eye from the REAL photograph (lashes/lid shading
 * and catchlights). The artwork is drawn under them, so it looks like it sits behind the
 * actual cornea instead of being pasted on top of the face.
 */
import { portrait as P, faceDetail } from '../../config/portrait.js';
import { drawEye } from './eyeArt.js';

export const K = 2.8; // canvas half-size in iris radii (room for the eye corners + glow)

/**
 * @param src   loaded portrait <img> (any of the sizes) or the 2× face-detail image
 * @param box   for the face-detail image: its placement in portrait fractions
 */
export function buildPhotoMaps(src, box = null) {
  const maps = {};
  const SW = src.naturalWidth, SH = src.naturalHeight;
  // Portrait-fraction → source pixel transform.
  const fx = box ? (u) => ((u - box.x0) / (box.x1 - box.x0)) * SW : (u) => u * SW;
  const fy = box ? (v) => ((v - box.y0) / (box.y1 - box.y0)) * SH : (v) => v * SH;
  const pxPerPortraitW = box ? SW / (box.x1 - box.x0) : SW;
  for (const [key, e] of Object.entries(P.eyes)) {
    const half = K * e.r * pxPerPortraitW;           // source pixels
    const cx = fx(e.x), cy = fy(e.y * 1);            // y is a fraction of HEIGHT
    const N = 256;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(src, cx - half, cy - half, half * 2, half * 2, 0, 0, N, N);
    const im = g.getImageData(0, 0, N, N);
    const d = im.data;
    // Mean luminance of the iris (lower 2/3, avoiding the lid shadow).
    const rIris = N / (2 * K);
    let sum = 0, cnt = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x - N / 2, dy = y - N / 2;
      if (dx * dx + dy * dy < rIris * rIris * 0.8 && dy > -rIris * 0.3) {
        const i = (y * N + x) * 4;
        sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; cnt++;
      }
    }
    const mean = Math.max(8, sum / Math.max(1, cnt));
    const shade = g.createImageData(N, N), hi = g.createImageData(N, N);
    for (let i = 0; i < d.length; i += 4) {
      const L = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
      const m = Math.min(1, L / (mean * 1.05));            // <1 where lashes/lids are darker than the iris
      const v = Math.round(255 * (0.25 + 0.75 * m));
      shade.data[i] = shade.data[i + 1] = shade.data[i + 2] = v; shade.data[i + 3] = 255;
      const h = Math.max(0, Math.min(1, (L - mean - 60) / 90)); // only true catchlights
      hi.data[i] = hi.data[i + 1] = hi.data[i + 2] = 255; hi.data[i + 3] = Math.round(255 * h);
    }
    const mk = (imgData) => { const cc = document.createElement('canvas'); cc.width = cc.height = N; cc.getContext('2d').putImageData(imgData, 0, 0); return cc; };
    maps[key] = { shade: mk(shade), hi: mk(hi), K };
  }
  return maps;
}

export function createEyeLayers(portraitLayer) {
  const layers = {};
  let photo = {};
  for (const key of Object.keys(P.eyes)) {
    const c = document.createElement('canvas');
    c.className = 'eye-layer';
    c.dataset.eye = key;
    c.setAttribute('aria-hidden', 'true');
    portraitLayer.appendChild(c);
    layers[key] = { canvas: c, ctx: c.getContext('2d'), res: 0, cssSize: 0 };
  }

  /** Position every eye canvas for the current portrait width (CSS px). */
  function layout(portraitW) {
    const portraitH = portraitW * (P.height / P.width);
    for (const [key, e] of Object.entries(P.eyes)) {
      const L = layers[key];
      const rpx = e.r * portraitW;
      L.cssSize = 2 * K * rpx;
      L.rpx = rpx;
      Object.assign(L.canvas.style, {
        left: `${e.x * portraitW - K * rpx}px`,
        top: `${e.y * portraitH - K * rpx}px`,
        width: `${L.cssSize}px`,
        height: `${L.cssSize}px`,
      });
    }
  }

  /**
   * @param states  { creative: {reveal, active, time, alpha, boost}, cyber: {...} }
   * @param camScale current camera zoom (raises canvas resolution while zooming)
   */
  function render(states, camScale = 1, screenOf = null, vw = innerWidth, vh = innerHeight) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const [key, L] of Object.entries(layers)) {
      const st = states[key];
      let visible = st && st.reveal > 0.001 && (st.alpha ?? 1) > 0.02;
      // Skip an eye that the camera has carried off screen.
      if (visible && screenOf) {
        const c = screenOf(key), half = L.cssSize * camScale / 2;
        if (c.x + half < 0 || c.x - half > vw || c.y + half < 0 || c.y - half > vh) visible = false;
      }
      L.canvas.style.visibility = visible ? 'visible' : 'hidden';
      if (!visible) continue;
      // While zooming, the sharp full-screen iris takes over early, so the in-face canvas can stay modest.
      const want = Math.min(camScale > 2 ? 640 : 1024, Math.max(32, Math.round(L.cssSize * (camScale > 2 ? 1 : dpr) * Math.max(1, camScale))));
      if (Math.abs(want - L.res) / Math.max(1, L.res) > 0.3 || L.res === 0) {
        L.res = want;
        L.canvas.width = L.canvas.height = want;
      }
      const ctx = L.ctx;
      const k = L.res / L.cssSize;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, L.res, L.res);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      drawEye(ctx, key, K * L.rpx, K * L.rpx, L.rpx, st, P.eyes[key].opening, photo[key]);
    }
  }

  return {
    layout, render, layers,
    setPhotoMaps(m) { photo = m || {}; },
    get photo() { return photo; },
  };
}

export { faceDetail };
