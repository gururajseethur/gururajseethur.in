/**
 * STAGES B + C — PARTICLE GS LOGO FORMATION AND METALLIC REVEAL
 *
 * • Particle destinations and colours are sampled from the APPROVED logo's alpha and
 *   RGB channels, so the swarm lands on the real logo shape (not a drawn outline).
 * • The real logo image sits in a CSS-3D container. Particles are projected on the canvas
 *   with exactly the same maths as the CSS transform, so beads, cyan wireframe and the
 *   solid logo always line up while the camera is tilted.
 * • Everything is a pure function of the intro clock t (seekable, skippable).
 */
import { mainIntro } from '../../config/mainIntro.js';
import { ease, lerp, progress, smoothstep, seeded, clamp } from '../../core/util.js';

const C = mainIntro.particles;
const LG = mainIntro.logo;
const D2R = Math.PI / 180;

/**
 * Metallic bead sprites, pre-rendered once at three focus levels (sharp / soft / bokeh).
 * Each sharp bead has a dark body, an environment reflection (bright sky on top, dark
 * floor below), a cool rim light and a tight specular point — so it reads as polished
 * metal rather than a flat dot.
 */
function makeBead(size, tint, blur) {
  const pad = Math.ceil(blur * 2.2);
  const c = document.createElement('canvas');
  c.width = c.height = size + pad * 2;
  const g = c.getContext('2d');
  const r = size / 2, cx = pad + r, cy = pad + r;
  if (blur) g.filter = `blur(${blur}px)`;
  // Body + environment reflection.
  const body = g.createLinearGradient(0, cy - r, 0, cy + r);
  if (tint === 'cyan') {
    body.addColorStop(0, '#c9fbff'); body.addColorStop(0.42, '#38d8e8');
    body.addColorStop(0.55, '#0a6e80'); body.addColorStop(1, '#043640');
  } else {
    body.addColorStop(0, '#ffffff'); body.addColorStop(0.36, '#d5dbe1');
    body.addColorStop(0.52, '#7d858e'); body.addColorStop(0.8, '#9aa3ac'); body.addColorStop(1, '#3a3f45');
  }
  g.fillStyle = body;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  // Spherical shading (darker edges).
  const shade = g.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.1, cx, cy, r);
  shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(0.8, 'rgba(0,0,0,0.1)'); shade.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = shade;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  // Cool rim light (bottom-right) and specular point (top-left).
  g.strokeStyle = tint === 'cyan' ? 'rgba(170,255,255,0.7)' : 'rgba(170,225,235,0.45)';
  g.lineWidth = Math.max(1, r * 0.12);
  g.beginPath(); g.arc(cx, cy, r * 0.9, 0.1, 1.5); g.stroke();
  const sp = g.createRadialGradient(cx - r * 0.35, cy - r * 0.38, 0, cx - r * 0.35, cy - r * 0.38, r * 0.32);
  sp.addColorStop(0, 'rgba(255,255,255,1)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sp;
  g.beginPath(); g.arc(cx - r * 0.35, cy - r * 0.38, r * 0.32, 0, Math.PI * 2); g.fill();
  c.pad = pad / size; // padding as a fraction of the bead diameter
  return c;
}

/** Starburst of soft light rays, painted once. */
let RAYS = null;
function rayTexture() {
  if (RAYS) return RAYS;
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.translate(S / 2, S / 2);
  for (let i = 0; i < 48; i++) {
    const h1 = Math.sin(i * 12.9898) * 43758.5453, n = h1 - Math.floor(h1);
    const ang = (i / 48) * Math.PI * 2 + n * 0.3;
    const len = (S / 2) * (0.25 + n * 0.75);
    const lg = g.createLinearGradient(0, 0, Math.cos(ang) * len, Math.sin(ang) * len);
    lg.addColorStop(0, `rgba(210,250,255,${0.22 * (0.4 + n)})`);
    lg.addColorStop(1, 'rgba(210,250,255,0)');
    g.strokeStyle = lg;
    g.lineWidth = 1 + n * 1.5;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(ang) * len, Math.sin(ang) * len); g.stroke();
  }
  RAYS = c;
  return c;
}

/** Bead set: [sharp, soft, bokeh] for one tint. */
const beadSet = (tint) => [makeBead(48, tint, 0), makeBead(48, tint, 2.2), makeBead(48, tint, 6)];

/** Sample the logo: returns targets with normalised positions (−0.5…0.5) and colour type. */
function sampleLogo(img, count) {
  const sw = 420, sh = Math.round(sw * img.naturalHeight / img.naturalWidth);
  const c = document.createElement('canvas');
  c.width = sw; c.height = sh;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, sw, sh);
  const data = g.getImageData(0, 0, sw, sh).data;
  const pool = [];
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const i = (y * sw + x) * 4;
      if (data[i + 3] > 150) pool.push(i);
    }
  }
  const rand = seeded(1234);
  const out = [];
  for (let n = 0; n < count && pool.length; n++) {
    const i = pool[Math.floor(rand() * pool.length)];
    const px = (i / 4) % sw, py = Math.floor(i / 4 / sw);
    const r = data[i], gg = data[i + 1], b = data[i + 2];
    out.push({
      u: (px + rand()) / sw - 0.5,
      v: (py + rand()) / sh - 0.5,
      cyan: b > r + 50 && gg > r + 30,
      lum: (r + gg + b) / 765,
    });
  }
  return out;
}

/** Cyan wireframe of the logo, made from the alpha channel's edges. */
function makeWireframe(img) {
  const w = img.naturalWidth, h = img.naturalHeight;
  const src = document.createElement('canvas');
  src.width = w; src.height = h;
  const sg = src.getContext('2d', { willReadFrequently: true });
  sg.drawImage(img, 0, 0);
  const a = sg.getImageData(0, 0, w, h).data;
  const edge = sg.createImageData(w, h);
  const e = edge.data;
  const A = (x, y) => a[((y * w) + x) * 4 + 3];
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const v = A(x, y) > 128;
      if (v && (A(x - 2, y) <= 128 || A(x + 2, y) <= 128 || A(x, y - 2) <= 128 || A(x, y + 2) <= 128)) {
        const o = (y * w + x) * 4;
        e[o] = 170; e[o + 1] = 245; e[o + 2] = 248; e[o + 3] = 255;
      }
    }
  }
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const og = out.getContext('2d');
  const tmp = document.createElement('canvas');
  tmp.width = w; tmp.height = h;
  tmp.getContext('2d').putImageData(edge, 0, 0);
  og.filter = 'blur(5px)';
  og.globalAlpha = 0.9;
  og.drawImage(tmp, 0, 0);
  og.filter = 'none';
  og.globalAlpha = 1;
  og.drawImage(tmp, 0, 0);
  return out;
}

export function createLogoFormation({ logoLayer, logo3d, solid, wireCanvas, sheen, fx, getLayout, tier, logoImg }) {
  const beadsSilver = beadSet('silver');
  const beadsCyan = beadSet('cyan');
  // Large out-of-focus beads drifting close to the camera (depth cue seen in the reference).
  const frand = seeded(321);
  const foreground = Array.from({ length: 12 }, () => ({
    x: frand() * 1.4 - 0.2, y: frand() * 1.2 - 0.1, r: 0.012 + frand() * 0.03,
    vx: (frand() - 0.5) * 0.05, vy: (frand() - 0.6) * 0.04, a: 0.12 + frand() * 0.18,
  }));
  const targets = logoImg ? sampleLogo(logoImg, tier.logo) : [];
  const wire = logoImg ? makeWireframe(logoImg) : null;
  if (wire) { wireCanvas.width = wire.width; wireCanvas.height = wire.height; }
  const wctx = wireCanvas.getContext('2d');

  // Per-particle motion parameters (deterministic).
  const rand = seeded(99);
  const arms = 4; // the reference swarm forms an X of four spiral arms
  const parts = targets.map((tg) => {
    const arm = Math.floor(rand() * arms);
    return {
      ...tg,
      arm: (arm / arms) * Math.PI * 2 + 0.55 + (rand() - 0.5) * 0.12, // four arms → the "X"
      s: Math.pow(rand(), 1.35),            // position along the arm (0 = centre, denser core)
      off: (rand() - 0.5) * 0.11 * (0.4 + rand()), // thickness of the arm
      z0: (rand() - 0.5) * 0.5,
      dep: C.burst[0] + rand() * (C.burst[1] - C.burst[0]), // when it leaves the swarm
      dur: 0.9 + rand() * 0.7,
      appear: C.appear + rand() * 0.9,
      keep: rand(),                          // stable subset when quality lowers the particle budget
      size: 0.45 + Math.pow(rand(), 2.2) * 1.5,  // mostly small beads, a few large ones
    };
  });

  /** Position on the rotating, contracting spiral arms at time t (logo-local px). */
  function armPos(p, t, W, out) {
    const R = lerp(1.2, 0.1, ease.inOutSine(progress(t, C.appear, C.burst[1] + 0.3))) * W;
    const r = p.s * R;
    const ang = p.arm + p.s * 2.4 * (R / W) + (t - C.appear) * 0.32;
    const px = -Math.sin(ang) * p.off * W, py = Math.cos(ang) * p.off * W;
    out.x = Math.cos(ang) * r + px;
    out.y = Math.sin(ang) * r * 0.8 + py;
    out.z = p.z0 * W * p.s * (R / W);
    return out;
  }
  const ap = { x: 0, y: 0, z: 0 };

  /** Camera/transform of the logo at time t (shared by CSS and canvas projection). */
  function transformAt(t) {
    const L = getLayout();
    const cam = C.camera;
    // Slow drift while the swarm forms, then the decisive pull-back seen at 12–14 s.
    const c = 0.12 * progress(t, cam.start, cam.hold) + 0.88 * ease.inOutCubic(progress(t, cam.hold, cam.end));
    const settle = ease.inOutCubic(progress(t, LG.settleToFinal[0], LG.settleToFinal[1]));
    const finalCx = L.logo.x + L.logo.w / 2, finalCy = L.logo.y + L.logo.h / 2;
    return {
      rx: lerp(cam.from.rotX, cam.to.rotX, c),
      ry: lerp(cam.from.rotY, cam.to.rotY, c),
      rz: lerp(cam.from.rotZ, cam.to.rotZ, c),
      sc: lerp(lerp(cam.from.scale, cam.to.scale, c), 1, settle),
      cx: lerp(L.vw / 2, finalCx, settle),
      cy: lerp(L.vh / 2, finalCy, settle),
      dx: lerp(L.vw / 2, finalCx, settle) - finalCx,
      dy: lerp(L.vh / 2, finalCy, settle) - finalCy,
      P: L.logo.w * 1.7,
      W: L.logo.w, H: L.logo.h,
    };
  }

  function project(x, y, z, T, out) {
    x *= T.sc; y *= T.sc; z *= T.sc;
    let c = Math.cos(T.rz * D2R), s = Math.sin(T.rz * D2R);
    let x1 = x * c - y * s, y1 = x * s + y * c;
    c = Math.cos(T.ry * D2R); s = Math.sin(T.ry * D2R);
    const x2 = x1 * c + z * s; let z2 = -x1 * s + z * c;
    c = Math.cos(T.rx * D2R); s = Math.sin(T.rx * D2R);
    const y3 = y1 * c - z2 * s; const z3 = y1 * s + z2 * c;
    const w = Math.max(0.08, 1 - z3 / T.P);
    out.x = T.cx + x2 / w; out.y = T.cy + y3 / w; out.w = w;
    return out;
  }

  /** Where the metallic wipe is (0 = left edge of logo … 1 = right edge). */
  const wipeAt = (t) => lerp(-0.25, 1.25, ease.inOutQuad(progress(t, LG.solidIn[0], LG.solidIn[1])));
  const wipeCoord = (u, v) => (u + 0.5) * 0.9 + (v + 0.5) * 0.25; // matches the 105° CSS gradient roughly

  function renderDom(t) {
    const T = transformAt(t);
    const visible = t >= C.appear - 0.1;
    logoLayer.style.visibility = visible ? 'visible' : 'hidden';
    logo3d.style.transform =
      `translate3d(${T.dx}px, ${T.dy}px, 0) perspective(${T.P}px) rotateX(${T.rx}deg) rotateY(${T.ry}deg) rotateZ(${T.rz}deg) scale(${T.sc})`;

    // Cyan wireframe: draws on outward from the centre, then gives way to the solid logo.
    const wOn = progress(t, C.wireframe[0], C.wireframe[1]);
    const wOff = 1 - smoothstep(LG.solidIn[0] + 0.3, LG.solidIn[1] + 0.2, t);
    const wireAlpha = wOn > 0 ? Math.min(1, wOn * 3) * wOff : 0;
    wireCanvas.style.opacity = wireAlpha;
    if (wire && wireAlpha > 0 && wOn < 1.001) {
      const ww = wire.width, wh = wire.height;
      wctx.clearRect(0, 0, ww, wh);
      wctx.save();
      wctx.beginPath();
      wctx.arc(ww / 2, wh / 2, Math.hypot(ww, wh) * 0.55 * ease.outCubic(wOn), 0, Math.PI * 2);
      wctx.clip();
      wctx.drawImage(wire, 0, 0);
      wctx.restore();
    }

    // Solid metallic logo wipes in diagonally.
    const X = wipeAt(t);
    if (t < LG.solidIn[0]) solid.style.opacity = 0;
    else {
      solid.style.opacity = 1;
      const m = X >= 1.2 ? 'none' : `linear-gradient(105deg, #000 ${(X * 100 - 8).toFixed(1)}%, transparent ${(X * 100 + 8).toFixed(1)}%)`;
      solid.style.maskImage = m;
      solid.style.webkitMaskImage = m;
    }

    // Light sweep across the metal.
    const sh = progress(t, LG.sheen[0], LG.sheen[1]);
    sheen.style.opacity = sh > 0 && sh < 1 ? Math.pow(Math.sin(sh * Math.PI), 0.6) * 0.75 : 0;
    const pos = `${lerp(110, -10, ease.inOutCubic(sh)).toFixed(2)}% 0`;
    sheen.style.backgroundPosition = `${pos}, ${pos}`;
  }

  const pt = { x: 0, y: 0, w: 1 };

  function renderParticles(ctx, t) {
    if (t < C.appear - 0.05 || t > LG.solidIn[1] + 0.3 || !parts.length) return;
    const T = transformAt(t);
    const L = getLayout();
    const W = T.W, H = T.H;
    const X = wipeAt(t);
    const baseR = W * 0.0033;
    const frac = tier.fraction ?? 1;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (t < p.appear || p.keep > frac) continue;
      // Reference choreography: spiral arms contract into a bright core, then each bead
      // bursts outward along a ray onto its sampled position in the real logo.
      armPos(p, Math.min(t, p.dep), W, ap);
      const k = ease.outCubic(progress(t, p.dep, p.dep + p.dur));
      const x = lerp(ap.x, p.u * W, k);
      const y = lerp(ap.y, p.v * H, k);
      const z = ap.z * (1 - k);
      project(x, y, z, T, pt);
      if (pt.x < -50 || pt.y < -50 || pt.x > L.vw + 50 || pt.y > L.vh + 50) continue;
      // Fade in, then fade out where the metallic wipe has passed.
      let a = clamp((t - p.appear) / 0.6);
      const wc = wipeCoord(p.u, p.v);
      a *= 1 - smoothstep(wc - 0.12, wc + 0.02, X);
      if (a <= 0.01) continue;
      const depth = Math.min(2.6, 1 / pt.w); // >1 when closer to the camera
      // Depth of field: the focal plane is the logo plane; beads in front/behind soften.
      const defocus = Math.abs(depth - 1) + Math.abs(ap.z) / W * 0.6 * (1 - k);
      const level = defocus < 0.12 ? 0 : defocus < 0.38 ? 1 : 2;
      const set = p.cyan ? beadsCyan : beadsSilver;
      const spr = set[level];
      const r = baseR * p.size * T.sc * depth * (p.cyan ? 0.85 : 1) * (level === 2 ? 1.25 : 1);
      const pad = spr.pad * r * 2;
      ctx.globalAlpha = a * (level === 2 ? 0.4 : level === 1 ? 0.85 : 1) * (0.8 + p.lum * 0.3);
      ctx.drawImage(spr, pt.x - r - pad, pt.y - r - pad, (r + pad) * 2, (r + pad) * 2);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Light that is not tied to individual beads:
   *  • the point the terminal collapses into, which becomes the swarm's core (boot → particles),
   *  • the bright central core and its rotating light rays while the logo forms,
   *  • big defocused beads drifting in front of the camera.
   */
  function renderLight(ctx, t) {
    const L = getLayout();
    const T = transformAt(t);
    const m = Math.min(L.vw, L.vh);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Terminal collapse → glowing point → swarm core.
    const pIn = smoothstep(5.95, 6.15, t) * 0.7, pOut = 1 - smoothstep(6.45, 7.0, t);
    if (pIn * pOut > 0.001) {
      const k = pIn * pOut;
      const g = ctx.createRadialGradient(L.vw / 2, L.vh / 2, 0, L.vw / 2, L.vh / 2, m * 0.09);
      g.addColorStop(0, `rgba(235,255,255,${0.95 * k})`);
      g.addColorStop(0.15, `rgba(120,240,255,${0.5 * k})`);
      g.addColorStop(1, 'rgba(25,230,240,0)');
      ctx.fillStyle = g;
      ctx.fillRect(L.vw / 2 - m * 0.09, L.vh / 2 - m * 0.09, m * 0.18, m * 0.18);
      // horizontal flare left by the collapsing terminal line
      const fl = (1 - smoothstep(6.05, 6.6, t)) * pIn;
      const lg = ctx.createLinearGradient(0, 0, L.vw, 0);
      lg.addColorStop(0, 'rgba(25,230,240,0)'); lg.addColorStop(0.5, `rgba(180,250,255,${0.55 * fl})`); lg.addColorStop(1, 'rgba(25,230,240,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, L.vh / 2 - 1.5, L.vw, 3);
    }
    // Central illumination with slowly rotating light rays.
    const core = smoothstep(6.9, 8.4, t) * (1 - smoothstep(10.8, 12.4, t));
    if (core > 0.001) {
      const c = project(0, 0, 0, T, { x: 0, y: 0, w: 1 });
      const R = T.W * T.sc * 0.22;
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R);
      g.addColorStop(0, `rgba(240,255,255,${0.85 * core})`);
      g.addColorStop(0.12, `rgba(170,235,245,${0.45 * core})`);
      g.addColorStop(0.45, `rgba(60,150,170,${0.12 * core})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(c.x - R, c.y - R, R * 2, R * 2);
      // Light rays: a cached starburst texture, rotated slowly (one drawImage per frame).
      const rs = R * 2.6;
      ctx.globalAlpha = core;
      ctx.translate(c.x, c.y); ctx.rotate(t * 0.05);
      ctx.drawImage(rayTexture(), -rs, -rs, rs * 2, rs * 2);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // Foreground bokeh beads.
    const fb = smoothstep(6.6, 7.6, t) * (1 - smoothstep(12.0, 13.4, t));
    if (fb > 0.001) {
      for (const f of foreground) {
        const x = (f.x + f.vx * (t - 6.4)) * L.vw, y = (f.y + f.vy * (t - 6.4)) * L.vh;
        const r = f.r * m * (1 + 0.6 * T.sc);
        ctx.globalAlpha = f.a * fb;
        const spr = beadsSilver[2];
        const pad = spr.pad * r * 2;
        ctx.drawImage(spr, x - r - pad, y - r - pad, (r + pad) * 2, (r + pad) * 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  return { renderDom, renderParticles, renderLight, transformAt, hasLogo: !!logoImg };
}
