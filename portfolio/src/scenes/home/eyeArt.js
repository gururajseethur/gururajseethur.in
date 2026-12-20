/**
 * EYE ARTWORK — resolution-independent drawing of both transformed irises.
 *
 * drawEye(ctx, kind, cx, cy, r, state, opening, photo)
 *   kind     'creative' (camera lens) | 'cyber' (biometric iris)
 *   cx, cy   iris centre in canvas pixels;  r = iris radius in canvas pixels
 *   state    { reveal 0–1, active 0–1, time s, alpha 0–1, boost 0–1 }
 *              reveal 0 = natural eye · reveal 1 = transformed · active 1 = selected side
 *   opening  eye-opening shape from config (units of iris radius)
 *   photo    optional maps cut from the real photograph (see eyes.js → buildPhotoMaps):
 *              shade — lashes, lid shadow and the iris's own texture (multiplied over the art)
 *              hi    — the real catchlights (screened over the art)
 *            so the artwork sits UNDER the actual cornea, lashes and reflections.
 *
 * The same function draws the small in-face eyes AND the full-screen iris during the zoom,
 * with identical geometry and lighting, so the hand-over between them is invisible.
 */
import { clamp, ease, hash01, smoothstep, lerp } from '../../core/util.js';

const TAU = Math.PI * 2;

/** Eyelid opening path (two quadratic curves through the lid apexes). */
export function openingPath(ctx, cx, cy, r, o) {
  const A = [cx + o.cornerA[0] * r, cy + o.cornerA[1] * r];
  const B = [cx + o.cornerB[0] * r, cy + o.cornerB[1] * r];
  const U = [cx + o.upper[0] * r, cy + o.upper[1] * r];
  const L = [cx + o.lower[0] * r, cy + o.lower[1] * r];
  const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
  ctx.beginPath();
  ctx.moveTo(A[0], A[1]);
  ctx.quadraticCurveTo(2 * U[0] - mx, 2 * U[1] - my, B[0], B[1]);
  ctx.quadraticCurveTo(2 * L[0] - mx, 2 * L[1] - my, A[0], A[1]);
  ctx.closePath();
}

/** Soft highlight: gradient halo with a bright core (never a flat disc). */
function specular(ctx, x, y, r, a = 1, tint = '255,255,255') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${tint},${a})`);
  g.addColorStop(0.25, `rgba(${tint},${0.55 * a})`);
  g.addColorStop(1, `rgba(${tint},0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

export function drawEye(ctx, kind, cx, cy, r, st, opening, photo) {
  const reveal = clamp(st.reveal ?? 1);
  if (reveal <= 0.001 || r < 0.5) return;
  const alpha = st.alpha ?? 1;
  const act = clamp(st.active ?? 0);
  const boost = st.boost ?? 0.4;
  const t = st.time || 0;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 0) Emitted light spilling onto the lids/skin (cyber only; physically plausible glow).
  if (kind === 'cyber' && !st.portal) {
    const spill = 0.03 * boost * reveal + 0.1 * act;
    const g = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 2.4);
    g.addColorStop(0, `rgba(40,225,240,${spill})`);
    g.addColorStop(1, 'rgba(40,225,240,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.fillRect(cx - r * 3.3, cy - r * 3.3, r * 6.6, r * 6.6);
    ctx.globalCompositeOperation = 'source-over';
  }

  // 1) Everything else stays inside the natural eye opening.
  if (opening) { openingPath(ctx, cx, cy, r, opening); ctx.clip(); }

  // Transformation sweep across the whole eye (visible even at full-portrait size).
  if (reveal < 1) drawTransformSweep(ctx, kind, cx, cy, r, reveal);

  // Cyber: soft cyan bloom on the white of the eye (the photo carries it in the full-screen iris).
  if (kind === 'cyber' && !st.portal) {
    const b = (0.05 + 0.1 * boost) * reveal + act * (0.15 + 0.03 * Math.sin(t * 2.2)); // slow "breathing" light
    const g = ctx.createRadialGradient(cx, cy, r * 0.95, cx, cy, r * 1.9);
    g.addColorStop(0, `rgba(60,235,250,${b})`);
    g.addColorStop(1, 'rgba(60,235,250,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r * 2.2, cy - r * 2.2, r * 4.4, r * 4.4);
  }

  // Active cyber eye: a biometric scan beam sweeps the whole eye every 2.4 s.
  if (kind === 'cyber' && act > 0.05 && reveal >= 1 && !st.portal) {
    const ph = (t % 2.4) / 2.4;
    if (ph < 0.55) {
      const k = ph / 0.55;
      const y = cy + lerp(-1.15, 1.15, ease.inOutSine(k)) * r;
      const a = Math.sin(k * Math.PI) * act;
      const gb = ctx.createLinearGradient(0, y - r * 0.55, 0, y + r * 0.06);
      gb.addColorStop(0, 'rgba(60,230,250,0)');
      gb.addColorStop(0.85, `rgba(60,230,250,${0.16 * a})`);
      gb.addColorStop(1, `rgba(200,255,255,${0.75 * a})`);
      ctx.fillStyle = gb;
      ctx.fillRect(cx - r * 2.6, y - r * 0.55, r * 5.2, r * 0.61);
    }
  }

  // 2) The iris itself, appearing from the pupil outward.
  const rr = r * ease.outCubic(clamp(reveal * 1.25));
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.clip();
  ctx.translate(cx, cy);
  const fx = { onset: st.onset ?? 99, px: st.parallax ? st.parallax.x : 0, py: st.parallax ? st.parallax.y : 0 };
  if (kind === 'creative') drawLens(ctx, r, t, reveal, act, boost, st.through || 0, fx);
  else drawCyber(ctx, r, t, reveal, act, boost, st.through || 0, fx);
  ctx.restore();

  // 3) Real photo on top: lashes / lid shadow (multiply) and real catchlights (screen).
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.02, 0, TAU); ctx.clip();
  if (photo && photo.shade) {
    const S = photo.K * r;
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = alpha * 0.6 * reveal;
    ctx.drawImage(photo.shade, cx - S, cy - S, S * 2, S * 2);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = alpha * 0.85 * reveal;
    ctx.drawImage(photo.hi, cx - S, cy - S, S * 2, S * 2);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    specular(ctx, cx - r * 0.28, cy - r * 0.36, r * 0.1, 0.8 * reveal);
  }
  ctx.globalAlpha = alpha;
  // Cornea: a faint glossy dome and a soft limbal ring keep it reading as a wet, round eye.
  const dome = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.45, 0, cx, cy, r);
  dome.addColorStop(0, `rgba(255,255,255,${0.1 * reveal})`);
  dome.addColorStop(0.6, 'rgba(255,255,255,0)');
  dome.addColorStop(0.86, 'rgba(0,0,0,0)');
  dome.addColorStop(1, `rgba(0,0,0,${0.45 * reveal})`);
  ctx.fillStyle = dome;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // Upper-lid shadow.
  const lid = ctx.createLinearGradient(0, cy - r, 0, cy - r * 0.2);
  lid.addColorStop(0, `rgba(0,0,0,${0.5 * reveal})`);
  lid.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lid;
  ctx.fillRect(cx - r, cy - r, r * 2, r);
  ctx.restore();

  ctx.restore();
}

/* ---------- pupil / aperture geometry (shared with the "through the pupil" mask) ---------- */
const N_BLADES = 7;
function lensAperture(r, t, rev, a, through, onset = 99) {
  // Focus pull when the eye becomes active: the aperture hunts briefly, then settles.
  const pull = onset < 1.6 ? Math.exp(-onset * 3.2) * Math.sin(onset * 11) * 0.09 * a : 0;
  const closeOpen = rev < 0.55 ? lerp(0.6, 0.1, ease.inOutCubic(clamp(rev / 0.55))) : lerp(0.1, 0.38, ease.outBack(clamp((rev - 0.55) / 0.45)));
  const focus = a * (0.08 + 0.05 * Math.sin(t * 1.6)) + Math.sin(t * 0.6) * 0.015;
  const base = clamp(closeOpen + focus - pull, 0.06, 0.62);
  const ap = r * lerp(base, 0.47, ease.inOutCubic(clamp(through)));
  return { ap, rot: -ap / r * 2.6 + t * 0.02 };
}
const cyberPupil = (r, through) => r * lerp(0.3, 0.47, ease.inOutCubic(clamp(through)));

/**
 * Screen shape of the pupil / aperture opening, so the next world can be revealed through
 * EXACTLY the same hole the iris draws. Returns { radius } or { radius, polygon:[[x,y]…] }.
 */
export function pupilShape(kind, cx, cy, r, st) {
  const t = st.time || 0, a = clamp(st.active ?? 0), through = st.through || 0;
  if (kind === 'cyber') return { radius: cyberPupil(r, through) };
  const { ap, rot } = lensAperture(r, t, 1, a, through);
  const polygon = [];
  for (let k = 0; k < N_BLADES; k++) { const th = rot + (k / N_BLADES) * TAU; polygon.push([cx + Math.cos(th) * ap, cy + Math.sin(th) * ap]); }
  return { radius: ap, polygon };
}

/* ---------- transformation sweep (natural → transformed) ---------- */
function drawTransformSweep(ctx, kind, cx, cy, r, k) {
  if (kind === 'cyber') {
    // A scanning line passes down across the eye, then back up.
    const p = k < 0.5 ? k / 0.5 : 1 - (k - 0.5) / 0.5;
    const y = cy + lerp(-1.3, 1.3, ease.inOutSine(p)) * r;
    const a = Math.sin(k * Math.PI);
    const g = ctx.createLinearGradient(0, y - r * 0.25, 0, y + r * 0.25);
    g.addColorStop(0, 'rgba(25,230,240,0)');
    g.addColorStop(0.5, `rgba(190,255,255,${0.85 * a})`);
    g.addColorStop(1, 'rgba(25,230,240,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r * 3, y - r * 0.25, r * 6, r * 0.5);
  } else {
    // A light glint travels across the eye as the lens forms.
    const x = cx + lerp(-2.4, 2.4, ease.inOutSine(clamp((k - 0.35) / 0.55))) * r;
    const a = Math.sin(clamp((k - 0.35) / 0.55) * Math.PI);
    if (a > 0.01) {
      const g = ctx.createLinearGradient(x - r * 0.6, 0, x + r * 0.6, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, `rgba(255,255,255,${0.6 * a})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r * 0.6, cy - r * 1.5, r * 1.2, r * 3);
    }
  }
}

/* ---------------- CAMERA LENS (creative) ---------------- */
function drawLens(ctx, r, t, rev, a, boost, through, fx) {
  const lw = (k) => Math.max(0.35, r * k);

  // Lens barrel body.
  const body = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
  body.addColorStop(0, '#141a22');
  body.addColorStop(0.7, '#0a0d12');
  body.addColorStop(1, '#1c2027');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();

  // Outer silver focus ring: brushed metal shading, brightest top-left (matches the key light).
  const ringForm = smoothstep(0.35, 0.85, rev);
  const segs = 96;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * TAU, a1 = ((i + 1.2) / segs) * TAU;
    const light = 0.52 + 0.32 * Math.cos(a0 * 2 - 0.9 + Math.PI / 2) + 0.12 * Math.cos(a0 * 6 + 1.3);
    const v = Math.round(lerp(40, 80 + 165 * clamp(light), ringForm));
    ctx.strokeStyle = `rgb(${v},${v + 3},${v + 9})`;
    ctx.lineWidth = r * 0.15;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.92, a0, a1); ctx.stroke();
  }
  // Knurled focus grip turning as the lens focuses.
  const pullRot = fx.onset < 1.6 ? Math.exp(-fx.onset * 2.5) * 0.9 * a : 0; // focus ring turns as focus is pulled
  const focusRot = t * 0.05 + a * 0.5 * Math.sin(t * 0.8) + pullRot + (1 - rev) * 2.2;
  ctx.strokeStyle = 'rgba(12,15,19,0.55)';
  ctx.lineWidth = lw(0.012);
  for (let i = 0; i < 72; i++) {
    const ang = focusRot + (i / 72) * TAU;
    const c = Math.cos(ang), s = Math.sin(ang);
    ctx.beginPath(); ctx.moveTo(c * r * 0.865, s * r * 0.865); ctx.lineTo(c * r * 0.985, s * r * 0.985); ctx.stroke();
  }
  ctx.strokeStyle = `rgba(240,244,248,${0.8 * ringForm})`;
  ctx.lineWidth = lw(0.014);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.845, 0, TAU); ctx.stroke();
  // Engraved focus scale (tiny marks) on the inner bevel.
  ctx.strokeStyle = 'rgba(200,210,220,0.35)';
  ctx.lineWidth = lw(0.006);
  for (let i = 0; i < 36; i++) {
    const ang = focusRot * 0.5 + (i / 36) * TAU;
    const len = i % 6 === 0 ? 0.05 : 0.025;
    ctx.beginPath(); ctx.moveTo(Math.cos(ang) * r * 0.82, Math.sin(ang) * r * 0.82);
    ctx.lineTo(Math.cos(ang) * r * (0.82 - len), Math.sin(ang) * r * (0.82 - len)); ctx.stroke();
  }

  // Inner barrel.
  ctx.fillStyle = '#06080b';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.76, 0, TAU); ctx.fill();

  // Aperture: closes in mechanically during the transformation, then opens; breathes when active.
  const N = N_BLADES;
  const { ap, rot: bladeRot } = lensAperture(r, t, rev, a, through, fx.onset);
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.75, 0, TAU); ctx.clip();
  const bladeFill = ctx.createRadialGradient(-r * 0.2, -r * 0.2, ap * 0.5, 0, 0, r * 0.75);
  bladeFill.addColorStop(0, '#323943');
  bladeFill.addColorStop(1, '#0c0f13');
  ctx.fillStyle = bladeFill;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.76, 0, TAU);
  for (let k = N; k >= 0; k--) { const th = bladeRot + (k / N) * TAU; ctx.lineTo(Math.cos(th) * ap, Math.sin(th) * ap); }
  ctx.fill('evenodd');
  for (let k = 0; k < N; k++) {
    const th = bladeRot + (k / N) * TAU;
    const x0 = Math.cos(th) * ap, y0 = Math.sin(th) * ap;
    const x1 = Math.cos(th + 1.05) * r * 0.78, y1 = Math.sin(th + 1.05) * r * 0.78;
    const qx = Math.cos(th + 0.25) * r * 0.62, qy = Math.sin(th + 0.25) * r * 0.62;
    ctx.strokeStyle = 'rgba(150,160,172,0.55)';
    ctx.lineWidth = lw(0.011);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(qx, qy, x1, y1); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = lw(0.02);
    ctx.beginPath(); ctx.moveTo(x0 * 1.03, y0 * 1.03); ctx.quadraticCurveTo(qx * 1.03, qy * 1.03, x1, y1); ctx.stroke();
  }
  ctx.restore();

  // Multi-layer optical glass seen through the aperture.
  ctx.save();
  ctx.beginPath();
  for (let k = 0; k <= N; k++) { const th = bladeRot + (k / N) * TAU; k ? ctx.lineTo(Math.cos(th) * ap, Math.sin(th) * ap) : ctx.moveTo(Math.cos(th) * ap, Math.sin(th) * ap); }
  ctx.clip();
  const glass = ctx.createRadialGradient(-ap * 0.25, -ap * 0.3, ap * 0.05, 0, 0, ap);
  glass.addColorStop(0, '#12354f');
  glass.addColorStop(0.5, '#06121e');
  glass.addColorStop(1, '#010306');
  ctx.fillStyle = glass;
  ctx.fillRect(-ap, -ap, ap * 2, ap * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = lw(0.007);
  const shift = fx.onset < 1.6 ? Math.exp(-fx.onset * 3) * Math.sin(fx.onset * 9) * 0.12 * a : 0;
  for (const k of [0.3, 0.56, 0.84]) { ctx.beginPath(); ctx.arc(0, 0, ap * k * (1 + shift * (1 - k)), 0, TAU); ctx.stroke(); }
  ctx.restore();

  // Anti-reflection coating: violet / green reflections across the front element
  // (inspired by the lens variation in your PSD). Strong enough to read at small sizes.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const coat = 0.5 + 0.35 * boost + 0.3 * a;
  ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.07;
  ctx.strokeStyle = `rgba(120,80,255,${0.45 * coat * rev})`;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.58, 3.75 + t * 0.03, 4.75 + t * 0.03); ctx.stroke();
  ctx.lineWidth = r * 0.045;
  ctx.strokeStyle = `rgba(60,170,255,${0.4 * coat * rev})`;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 3.55, 4.2); ctx.stroke();
  ctx.strokeStyle = `rgba(70,230,170,${0.3 * coat * rev})`;
  ctx.lineWidth = r * 0.035;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0.4 - t * 0.02, 1.1 - t * 0.02); ctx.stroke();
  // Warm reflection of the key light.
  specular(ctx, -r * 0.3, -r * 0.38, r * 0.32, 0.25 + 0.2 * a, '255,240,220');
  // Curved window reflection on the front element; it slides with the visitor's pointer
  // (parallax), which is what makes glass read as glass.
  const wx = -r * 0.34 - fx.px * r * 0.14, wy = -r * 0.3 - fx.py * r * 0.1;
  ctx.save();
  ctx.translate(wx, wy); ctx.rotate(-0.5);
  const wg = ctx.createLinearGradient(-r * 0.22, 0, r * 0.22, 0);
  wg.addColorStop(0, 'rgba(255,255,255,0)');
  wg.addColorStop(0.5, `rgba(235,245,255,${(0.18 + 0.32 * a) * rev})`);
  wg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = wg;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.24, r * 0.1, 0, 0, TAU); ctx.fill();
  ctx.restore();
  // Faint anamorphic streak across the lens when active.
  if (a > 0.05) {
    const sy = -r * 0.05 + fx.py * r * 0.06;
    const sg = ctx.createLinearGradient(-r, 0, r, 0);
    sg.addColorStop(0, 'rgba(120,170,255,0)');
    sg.addColorStop(0.5, `rgba(170,205,255,${0.35 * a})`);
    sg.addColorStop(1, 'rgba(120,170,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(-r, sy - r * 0.012, r * 2, r * 0.024);
  }
  ctx.restore();

  // Moving glint along the silver ring: periodic when idle, continuous when active.
  const cycle = (t % 5) / 5;
  const idleGlint = smoothstep(0, 0.1, cycle) * (1 - smoothstep(0.18, 0.3, cycle));
  const gA = Math.max(idleGlint * (0.5 + boost * 0.5), a) * rev;
  if (gA > 0.02) {
    const g0 = a > 0.5 ? t * 1.3 : -1.2 + cycle * 9;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = `rgba(255,255,255,${0.85 * gA})`;
    ctx.lineWidth = r * 0.05;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.92, g0, g0 + 0.45); ctx.stroke();
    ctx.restore();
  }
}

/* ---------------- BIOMETRIC IRIS (cyber) ---------------- */
function drawCyber(ctx, r, t, rev, a, boost, through, fx) {
  const lw = (k) => Math.max(0.35, r * k);
  const form = (p0, p1) => smoothstep(p0, p1, rev);

  // Deep teal iris base with an inner cyan glow.
  const base = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r);
  base.addColorStop(0, '#04384a');
  base.addColorStop(0.55, '#022331');
  base.addColorStop(1, '#010a11');
  ctx.fillStyle = base;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();

  // Digital iris fibres (crypts), drawn in radially during the transformation.
  const fib = form(0.15, 0.7);
  const spin = t * 0.06;
  ctx.lineWidth = lw(0.012);
  for (let i = 0; i < 120; i++) {
    if (hash01(i, 9) > fib) continue;
    const ang = spin + (i / 120) * TAU + hash01(i, 1) * 0.05;
    const r0 = r * (0.34 + hash01(i, 2) * 0.05);
    const r1 = r * (0.55 + hash01(i, 3) * 0.33);
    const c = Math.cos(ang), s = Math.sin(ang);
    ctx.strokeStyle = `rgba(60,230,245,${(0.16 + 0.24 * hash01(i, 4)) * (0.75 + 0.4 * a + 0.3 * boost)})`;
    ctx.beginPath(); ctx.moveTo(c * r0, s * r0); ctx.lineTo(c * r1, s * r1); ctx.stroke();
  }
  // Data "crypts": small dashes at mid radius.
  ctx.fillStyle = `rgba(160,250,255,${0.35 * fib})`;
  for (let i = 0; i < 28; i++) {
    const ang = -spin * 1.5 + (i / 28) * TAU;
    ctx.fillRect(Math.cos(ang) * r * 0.5 - r * 0.012, Math.sin(ang) * r * 0.5 - r * 0.012, r * 0.024, r * 0.024);
  }

  // Outer segmented scanning ring (spins up during the transformation, faster when active).
  const ringIn = form(0.45, 0.85);
  const spinUp = (1 - ringIn) * 6;
  const lockOn = fx.onset < 1.2 ? Math.exp(-fx.onset * 4) * a : 0; // ring flares as the eye locks on
  const ring1 = t * (0.22 + 1.2 * a) + spinUp + lockOn * 1.5;
  // Glow is drawn as a wide, faint stroke under the sharp one (much cheaper than shadowBlur).
  for (const [w, al] of [[0.16, 0.18 + 0.15 * a + 0.08 * boost + 0.5 * lockOn], [0.055, 0.75 + 0.25 * a]]) {
    ctx.strokeStyle = `rgba(40,235,250,${al * ringIn})`;
    ctx.lineWidth = lw(w);
    for (let k = 0; k < 4; k++) {
      const a0 = ring1 + (k / 4) * TAU;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.93, a0, a0 + TAU / 4 - 0.32); ctx.stroke();
    }
  }
  // Tick ring.
  ctx.lineWidth = lw(0.012);
  ctx.strokeStyle = `rgba(170,250,255,${0.7 * ringIn})`;
  for (let i = 0; i < 72; i++) {
    const ang = -t * 0.12 + (i / 72) * TAU;
    const len = i % 6 === 0 ? 0.1 : 0.045;
    const c = Math.cos(ang), s = Math.sin(ang);
    ctx.beginPath(); ctx.moveTo(c * r * 0.81, s * r * 0.81); ctx.lineTo(c * r * (0.81 - len), s * r * (0.81 - len)); ctx.stroke();
  }
  // Dashed counter-rotating ring.
  ctx.setLineDash([r * 0.06, r * 0.035]);
  ctx.lineWidth = lw(0.02);
  ctx.strokeStyle = `rgba(25,230,240,${0.65 * ringIn})`;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.64, -t * 0.3, -t * 0.3 + TAU); ctx.stroke();
  ctx.setLineDash([]);

  // Pupil with a glowing rim.
  const pr = cyberPupil(r, through);
  const pg = ctx.createRadialGradient(0, 0, pr * 0.9, 0, 0, pr * 1.45);
  pg.addColorStop(0, `rgba(90,240,255,${0.35 + 0.3 * a + 0.1 * boost})`);
  pg.addColorStop(1, 'rgba(90,240,255,0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.arc(0, 0, pr * 1.45, 0, TAU); ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(0, 0, pr, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#6ff6ff';
  ctx.lineWidth = lw(0.035);
  ctx.beginPath(); ctx.arc(0, 0, pr, 0, TAU); ctx.stroke();

  // Targeting reticle locks on at the end of the transformation.
  const lock = form(0.7, 1) * (1 - clamp(through * 3));
  ctx.strokeStyle = `rgba(210,255,255,${(0.6 + 0.35 * a) * lock})`;
  ctx.lineWidth = lw(0.016);
  const g = r * lerp(0.6, 0.36, lock), h = r * lerp(0.8, 0.52, lock);
  ctx.beginPath();
  ctx.moveTo(-h, 0); ctx.lineTo(-g, 0); ctx.moveTo(g, 0); ctx.lineTo(h, 0);
  ctx.moveTo(0, -h); ctx.lineTo(0, -g); ctx.moveTo(0, g); ctx.lineTo(0, h);
  ctx.stroke();
  ctx.fillStyle = `rgba(140,250,255,${(0.6 + 0.4 * Math.sin(t * 3)) * lock})`;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.045, 0, TAU); ctx.fill();

  // Periodic biometric scan pulse (idle) / radar sweep and scanning line (active).
  const cycle = (t % 4) / 4;
  const pulse = (1 - cycle) * smoothstep(0, 0.05, cycle) * (0.4 + 0.6 * boost) * rev;
  if (pulse > 0.02) {
    ctx.strokeStyle = `rgba(160,255,255,${0.6 * pulse})`;
    ctx.lineWidth = lw(0.025);
    ctx.beginPath(); ctx.arc(0, 0, r * lerp(0.32, 1, cycle), 0, TAU); ctx.stroke();
  }
  if (a > 0.02) {
    const sweep = t * 2.4;
    ctx.save();
    ctx.globalAlpha *= a;
    const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    sg.addColorStop(0, 'rgba(25,230,240,0)');
    sg.addColorStop(1, 'rgba(25,230,240,0.4)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, sweep, sweep + 0.75); ctx.closePath(); ctx.fill();
    const sy = Math.sin(t * 1.7) * r * 0.8;
    const ln = ctx.createLinearGradient(0, sy - r * 0.08, 0, sy + r * 0.08);
    ln.addColorStop(0, 'rgba(25,230,240,0)');
    ln.addColorStop(0.5, 'rgba(170,255,255,0.6)');
    ln.addColorStop(1, 'rgba(25,230,240,0)');
    ctx.fillStyle = ln;
    ctx.fillRect(-r, sy - r * 0.08, r * 2, r * 0.16);
    ctx.restore();
  }
}
