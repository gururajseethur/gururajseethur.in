/**
 * HOME — eye transformation, interactive idle state, selection and the multi-stage eye zoom.
 *
 * Input model
 *   Desktop pointer: the pointer's side ALWAYS decides the active portfolio (an older keyboard
 *            or touch selection never overrides it). Scrolling forward previews the journey;
 *            past the threshold the destination locks and the zoom completes. Scrolling back,
 *            Esc, moving to the other side, or simply stopping drains the preview away.
 *   Touch:   tap near an eye (non-overlapping regions, nearest eye wins) or its label to
 *            select; swipe up to drive / commit the zoom, or press Enter.
 *   Keyboard: Tab to a label, Enter to go; ← / → select; Esc cancels.
 */
import { gsap } from 'gsap';
import { interaction as IX } from '../../config/interaction.js';
import { mainIntro } from '../../config/mainIntro.js';
import { portrait as PC, homeLayouts, faceDetail } from '../../config/portrait.js';
import { S } from '../../core/stateMachine.js';
import { clamp, ease, lerp, progress, smoothstep, isTouchDevice, fitCanvas, prefersReducedMotion } from '../../core/util.js';
import { createEyeLayers, buildPhotoMaps } from './eyes.js';
import { drawEye, pupilShape } from './eyeArt.js';

const SIDES = ['creative', 'cyber'];

export function createHome(ctx) {
  const { els, getLayout, camera, machine, background, layoutKey: initialLayout, quality } = ctx;
  const eyes = createEyeLayers(els.portraitLayer);
  const portal = els.portal;
  const pctx = portal.getContext('2d');
  let portalDpr = 1;

  const touch = isTouchDevice();
  const ui = els.homeUi;
  const labels = Object.fromEntries(SIDES.map((s) => [s, ui.querySelector(`.eye-label[data-eye="${s}"]`)]));
  const hits = Object.fromEntries(SIDES.map((s) => [s, ui.querySelector(`.eye-hit[data-eye="${s}"]`)]));
  const hint = ui.querySelector('.home-hint');
  const enterBtn = ui.querySelector('.enter-btn');
  const tints = Object.fromEntries(SIDES.map((s) => [s, ui.querySelector(`.side-tint.${s}`)]));

  // Defocus vignette around the eye during the journey: a fixed radial gradient moved and
  // scaled by the compositor (no per-frame painting).
  const vignette = document.createElement('div');
  vignette.className = 'zoom-vignette';
  vignette.setAttribute('aria-hidden', 'true');
  portal.parentNode.insertBefore(vignette, portal);
  const VIG_UNIT = 100; // gradient is authored for an iris radius of 100 px

  // Face detail layer (2× crop from the PSD master), lazy-loaded.
  const faceImg = document.createElement('img');
  faceImg.className = 'face-detail';
  faceImg.alt = '';
  faceImg.setAttribute('aria-hidden', 'true');
  els.portraitLayer.insertBefore(faceImg, els.portraitLayer.querySelector('.eye-layer'));

  const st = {
    reveal: { creative: 0, cyber: 0 },
    active: { creative: 0, cyber: 0 },
    inputMode: touch ? 'touch' : 'pointer',
    hover: null, selected: null, pointerX: null, pointerY: null,
    parallax: { x: 0, y: 0 }, onset: { creative: 99, cyber: 99 }, lastWant: null,
    // camera rest position for the chosen homepage layout (A/B/C)
    layoutKey: initialLayout || homeLayouts.active,
    rest: { s: 1, tx: 0, ty: 0 },
    restFrom: null, restT: 1, restDur: 0,
    // journey
    eye: null, t: 0, target: 0, acc: 0, committed: false, lastWheelAt: 0,
    tween: null, onArrive: null, onPupil: null, returning: false,
    transforming: false, transformT: 0, transformDone: null, idleReady: false,
  };

  /* ---------------- layout & rest camera ---------------- */

  function restFor(L, key) {
    const V = homeLayouts[key] || homeLayouts.A;
    const orient = L.landscape ? 'landscape' : 'portrait';
    const pick = (v) => (v && typeof v === 'object' ? v[orient] : v);
    const cr = L.eyes.creative, cy = L.eyes.cyber;
    const F = { x: (cr.x + cy.x) / 2, y: (cr.y + cy.y) / 2 };
    let s = 1;
    if (V.faceWidthOfVw) {
      const faceW = Math.abs(cy.x - cr.x) * 2.5;
      s = clamp((pick(V.faceWidthOfVw) * L.vw) / faceW, 1, V.maxScale || 4);
    } else s = pick(V.scale) || 1;
    if (s === 1 && !V.eyesAtY) return { s: 1, tx: 0, ty: 0 };
    const tx = L.vw / 2 - s * F.x;
    let ty = pick(V.eyesAtY) * L.vh - s * F.y;
    const bottom = ty + s * (L.portrait.y + L.portrait.h);
    if (bottom < L.vh) ty += L.vh - bottom; // never lift the portrait off the bottom edge
    return { s, tx, ty };
  }

  function setLayout(key, { animate = true } = {}) {
    st.layoutKey = homeLayouts[key] ? key : 'A';
    const target = restFor(getLayout(), st.layoutKey);
    if (!animate) { st.rest = target; st.restT = 1; return 0; }
    st.restFrom = { ...st.rest }; st.restT = 0;
    st.restDur = Math.max(0.8, homeLayouts[st.layoutKey].dolly || 1.2);
    return st.restDur;
  }

  function relayout() {
    const L = getLayout();
    eyes.layout(L.portrait.w);
    const b = faceDetail.box;
    Object.assign(faceImg.style, {
      left: `${b.x0 * L.portrait.w}px`, top: `${b.y0 * L.portrait.h}px`,
      width: `${(b.x1 - b.x0) * L.portrait.w}px`, height: `${(b.y1 - b.y0) * L.portrait.h}px`,
    });
    portalDpr = fitCanvas(portal, L.vw, L.vh, quality ? quality.dpr('portal') : 1.5);
    if (st.restT >= 1) st.rest = restFor(L, st.layoutKey);
  }

  if (quality) quality.onChange(() => { const L = getLayout(); portalDpr = fitCanvas(portal, L.vw, L.vh, quality.dpr('portal')); });

  function sideAt(x) {
    const L = getLayout();
    const a = camera.toScreen(L.eyes.creative), b = camera.toScreen(L.eyes.cyber);
    return x < (a.x + b.x) / 2 ? 'creative' : 'cyber';
  }

  const boost = () => (homeLayouts[st.layoutKey] || homeLayouts.A).eyeBoost;

  /* ---------------- photo integration ---------------- */

  function usePortraitForMaps(img) { if (img) eyes.setPhotoMaps(buildPhotoMaps(img)); }
  function loadFaceDetail(url) {
    if (!url || faceImg.src) return;
    faceImg.onload = () => {
      // Decode before it is ever shown, so the first close-up does not stall.
      (faceImg.decode ? faceImg.decode().catch(() => {}) : Promise.resolve()).then(() => faceImg.classList.add('is-loaded'));
      try { eyes.setPhotoMaps(buildPhotoMaps(faceImg, faceDetail.box)); } catch { /* keep portrait-based maps */ }
    };
    faceImg.src = url;
  }

  /* ---------------- eye transformation ---------------- */

  function playTransformation(done, { instant = false } = {}) {
    machine.go(S.EYE_TRANSFORMATION);
    if (instant) {
      st.reveal.creative = st.reveal.cyber = 1;
      st.transforming = false;
      setLayout(st.layoutKey, { animate: false });
      enterIdle();
      if (done) done();
      return;
    }
    // Layouts B/C first glide the camera in, then the eyes transform.
    const dolly = setLayout(st.layoutKey, { animate: (homeLayouts[st.layoutKey].dolly || 0) > 0 });
    st.transformT = dolly ? -dolly * 0.55 : 0;
    st.transformDone = done;
    st.transforming = true;
  }

  function enterIdle() {
    machine.go(S.HOME_IDLE);
    st.idleReady = true;
    ui.hidden = false;
    ui.classList.add('is-ready');
    updateHint();
  }

  function updateHint() {
    if (st.committed) { hint.textContent = ''; return; }
    if (st.inputMode === 'touch') hint.textContent = st.selected ? 'Swipe up or tap Enter' : 'Tap an eye to choose';
    else hint.textContent = 'Point to a side · scroll to enter';
  }

  /* ---------------- selection ---------------- */

  function select(side) {
    st.selected = side;
    ui.dataset.selected = side || '';
    const showEnter = st.inputMode === 'touch' && side && machine.is(S.HOME_IDLE, S.EYE_ZOOM);
    enterBtn.hidden = !showEnter;
    if (showEnter) enterBtn.textContent = side === 'cyber' ? 'Enter cybersecurity' : 'Enter creative';
    updateHint();
  }

  /** The side that is "on": the pointer wins for mouse users; selection for touch/keyboard. */
  const activeSide = () => st.eye || (st.inputMode === 'pointer' ? st.hover : st.selected);

  /* ---------------- journey control ---------------- */

  function flashNeedSide() {
    ui.classList.add('needs-side');
    setTimeout(() => ui.classList.remove('needs-side'), 900);
  }

  function beginPreview(side) {
    if (st.committed) return false;
    if (!machine.is(S.HOME_IDLE, S.EYE_ZOOM)) return false;
    if (!side) { flashNeedSide(); return false; }
    if (machine.is(S.HOME_IDLE)) { st.eye = side; machine.go(S.EYE_ZOOM, { eye: side, preview: true }); }
    return st.eye === side;
  }

  function setAcc(v) {
    st.acc = clamp(v);
    st.target = ease.outQuad(st.acc) * IX.scroll.previewDepth;
    if (st.acc >= IX.scroll.commitAt) commit();
  }

  /** Drain the preview back to the homepage (before the destination is locked). */
  function cancel() {
    if (st.committed) return;
    st.acc = 0; st.target = 0;
  }

  function commit(side) {
    if (st.committed) return;
    if (side && !beginPreview(side)) return;
    if (!st.eye) return;
    st.committed = true;
    updateHint();
    ui.classList.add('is-committed');
    document.documentElement.classList.add('journey-committed'); // hides every homepage overlay
    const full = prefersReducedMotion() ? 0.8 : IX.camera.zoomDuration;
    const proxy = { t: st.t };
    st.tween = gsap.to(proxy, {
      t: 1, duration: Math.max(0.5, full * (1 - st.t * 0.6)), ease: 'power1.inOut',
      onUpdate: () => { st.t = st.target = proxy.t; },
      onComplete: () => {
        st.tween = null;
        const cb = st.onArrive;
        if (cb) cb(st.eye);
      },
    });
  }

  function enter(side, { fast = false } = {}) {
    if (!machine.is(S.HOME_IDLE)) return;
    if (!beginPreview(side)) return;
    if (fast) st.t = st.target = 0.5;
    commit();
  }

  /**
   * Before a return journey: put the camera at rest (nearly invisible) so the browser
   * rasterises the scene layer at normal scale. Otherwise it would keep the huge raster from
   * the end of the forward zoom and every frame of the way back would be slow.
   */
  function prepareReturn() {
    setLayout(st.layoutKey, { animate: false });
    camera.set(st.rest.s, st.rest.tx, st.rest.ty);
    els.world.style.opacity = '0.001';
  }

  /** Reverse journey: from inside the eye back to the homepage composition. */
  function returnFrom(side, done) {
    if (st.tween) st.tween.kill();
    st.eye = side; st.committed = true; st.returning = true;
    ui.classList.add('is-committed');
    document.documentElement.classList.add('journey-committed');
    st.t = st.target = 1;
    st.reveal.creative = st.reveal.cyber = 1;
    setLayout(st.layoutKey, { animate: false });
    ui.hidden = false;
    const proxy = { t: 1 };
    st.tween = gsap.to(proxy, {
      t: 0, duration: prefersReducedMotion() ? 0.8 : IX.camera.returnDuration, ease: 'power1.inOut',
      onUpdate: () => { st.t = st.target = proxy.t; },
      onComplete: () => {
        st.tween = null; st.returning = false;
        resetJourney();
        enterIdle();
        if (done) done();
      },
    });
  }

  /** Clear every trace of the previous journey (also clears obsolete selections). */
  function resetJourney() {
    st.eye = null; st.t = st.target = st.acc = 0; st.committed = false;
    ui.classList.remove('is-committed', 'is-previewing');
    document.documentElement.classList.remove('journey-committed');
    vignette.style.opacity = 0; vignette.style.display = 'none';
    camera.set(st.rest.s, st.rest.tx, st.rest.ty);
    els.world.style.opacity = '';
    els.logoLayer.style.opacity = '';
    portal.style.opacity = 0;
    if (st.onPupil) st.onPupil(null);
    select(null);
    st.hover = st.inputMode === 'pointer' && st.pointerX !== null ? sideAt(st.pointerX) : null;
  }

  /* ---------------- input ---------------- */

  function onPointerMove(e) {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    st.inputMode = 'pointer';
    st.pointerX = e.clientX;
    st.pointerY = e.clientY;
    if (st.selected) select(null); // an old selection never overrides the live pointer
    if (st.committed) return;
    const side = sideAt(e.clientX);
    st.hover = side;
    // Moving to the other side during a preview drains it; the next scroll starts fresh.
    if (machine.is(S.EYE_ZOOM) && st.eye && st.eye !== side) cancel();
    updateHint();
  }
  function onPointerLeave() { if (!st.committed) st.hover = null; }

  function onWheel(e) {
    if (e.ctrlKey || e.metaKey || !machine.is(S.HOME_IDLE, S.EYE_ZOOM)) return;
    e.preventDefault();
    if (st.committed) return;
    const L = getLayout();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? L.vh : 1;
    const d = e.deltaY * unit;
    if (Math.abs(d) < IX.scroll.minEventDelta) return;
    if (st.acc === 0 && d <= 0) return;
    const side = st.eye || activeSide();
    if (!beginPreview(side)) return;
    st.lastWheelAt = performance.now();
    setAcc(st.acc + d / IX.scroll.pixelsToCommit);
    if (st.acc <= 0) cancel();
  }

  let touchY0 = null, touchSide = null;
  function onTouchStart(e) {
    st.inputMode = 'touch';
    if (e.touches.length !== 1) { onTouchEnd(); return; }
    if (!machine.is(S.HOME_IDLE, S.EYE_ZOOM) || st.committed) return;
    touchY0 = e.touches[0].clientY;
    touchSide = st.selected;
  }
  function onTouchMove(e) {
    if (e.touches.length !== 1) { onTouchEnd(); return; }
    if (touchY0 === null || st.committed) return;
    const dy = touchY0 - e.touches[0].clientY;
    if (dy > 8) {
      e.preventDefault();
      const side = touchSide || st.selected;
      if (!side) { flashNeedSide(); return; }
      if (!beginPreview(side)) return;
      st.lastWheelAt = performance.now();
      setAcc(dy / (IX.touch.swipeCommitOfVh * getLayout().vh));
    }
  }
  function onTouchEnd() {
    if (touchY0 === null) return;
    touchY0 = null;
    if (!st.committed && st.acc > 0) cancel();
  }

  /** Touch: the nearest eye wins, within a generous radius — no precise iris hit needed. */
  function onTap(e) {
    if (st.inputMode !== 'touch' || !machine.is(S.HOME_IDLE)) return;
    if (e.target.closest('button, a')) return;
    const L = getLayout();
    const a = camera.toScreen(L.eyes.creative), b = camera.toScreen(L.eyes.cyber);
    const da = Math.hypot(e.clientX - a.x, e.clientY - a.y), db = Math.hypot(e.clientX - b.x, e.clientY - b.y);
    const side = da < db ? 'creative' : 'cyber';
    const reach = Math.max(IX.touch.eyeHitRadiusPx, Math.hypot(a.x - b.x, a.y - b.y) * 1.2);
    if (Math.min(da, db) > reach) return;
    if (st.selected === side) enter(side); else select(side);
  }

  function onKey(e) {
    if (e.key === 'Escape') { if (!st.committed) { cancel(); select(null); } return; }
    if (!machine.is(S.HOME_IDLE)) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      st.inputMode = 'keyboard';
      const side = e.key === 'ArrowLeft' ? 'creative' : 'cyber';
      select(side); labels[side].focus();
    }
  }

  for (const side of SIDES) {
    const go = () => (st.inputMode === 'touch' && st.selected !== side ? select(side) : enter(side));
    labels[side].addEventListener('click', go);
    hits[side].addEventListener('click', go);
    labels[side].addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') st.inputMode = 'keyboard'; });
    labels[side].addEventListener('focus', () => { if (st.inputMode === 'keyboard') select(side); });
    // pointerenter (not mouseenter): taps also emit compatibility mouse events, which must
    // not switch a touch visitor into pointer mode.
    labels[side].addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !st.committed) { st.inputMode = 'pointer'; st.hover = side; } });
  }
  window.addEventListener('keydown', (e) => { if (e.key === 'Tab') st.inputMode = 'keyboard'; }, true);
  enterBtn.addEventListener('click', () => st.selected && enter(st.selected));

  const stage = els.stage;
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('wheel', onWheel, { passive: false });
  stage.addEventListener('touchstart', onTouchStart, { passive: true });
  stage.addEventListener('touchmove', onTouchMove, { passive: false });
  stage.addEventListener('touchend', onTouchEnd);
  stage.addEventListener('touchcancel', onTouchEnd);
  stage.addEventListener('click', onTap);
  window.addEventListener('keydown', onKey);

  /* ---------------- per-frame render ---------------- */

  function tick(dt, time) {
    const L = getLayout();
    const visible = !machine.is(S.PORTFOLIO_CONTENT, S.PORTFOLIO_INTRO, S.LOADING) && !machine.inIntro();
    if (!visible) return false;

    // Rest camera glide (layout B/C dolly or live layout switch).
    if (st.restT < 1) {
      st.restT = Math.min(1, st.restT + dt / st.restDur);
      const target = restFor(L, st.layoutKey), k = ease.inOutCubic(st.restT);
      st.rest = { s: Math.exp(lerp(Math.log(st.restFrom.s), Math.log(target.s), k)), tx: lerp(st.restFrom.tx, target.tx, k), ty: lerp(st.restFrom.ty, target.ty, k) };
    }

    // Eye transformation clock (may start negative while a dolly runs).
    if (st.transforming && machine.is(S.EYE_TRANSFORMATION)) {
      st.transformT += dt;
      const k = Math.max(0, st.transformT) / mainIntro.eyes.duration;
      st.reveal.creative = ease.inOutCubic(progress(k, 0.0, 0.8));
      st.reveal.cyber = ease.inOutCubic(progress(k, 0.15, 0.97));
      if (k >= 1) {
        st.transforming = false;
        enterIdle();
        const cb = st.transformDone; st.transformDone = null;
        if (cb) cb();
      }
    }

    // Pre-commit preview: gentle drain after the visitor stops scrolling.
    if (!st.committed) {
      if (st.acc > 0 && performance.now() - st.lastWheelAt > IX.scroll.idleGraceMs) {
        setAcc(st.acc - IX.scroll.decayPerSecond * dt);
      }
      st.t = lerp(st.t, st.target, 1 - Math.exp(-dt * 8));
      if (st.t < 0.0008 && st.target === 0 && machine.is(S.EYE_ZOOM)) {
        machine.go(S.HOME_IDLE);
        resetJourney();
      }
    }

    // Activation (with an "onset" clock so each eye can play a short lock-on / focus pull).
    const want = activeSide();
    if (want !== st.lastWant) { if (want) st.onset[want] = 0; st.lastWant = want; }
    for (const side of SIDES) st.onset[side] += dt;
    if (st.pointerX !== null) {
      const kp = 1 - Math.exp(-dt * 3);
      st.parallax.x = lerp(st.parallax.x, (st.pointerX / L.vw - 0.5) * 2, kp);
      st.parallax.y = lerp(st.parallax.y, (st.pointerY / L.vh - 0.5) * 2, kp);
    }
    const ka = 1 - Math.exp(-dt * IX.hoverEase);
    for (const side of SIDES) {
      st.active[side] = lerp(st.active[side], want === side ? 1 : 0, ka);
      tints[side].style.opacity = (st.active[side] * clamp(1 - st.t * 4) * 0.9).toFixed(3);
    }
    ui.dataset.active = want || '';
    ui.classList.toggle('is-previewing', st.t > 0.01 && !st.committed);

    // Camera.
    let sol = null;
    if (st.eye && st.t > 0) sol = camera.zoomTo(L, st.eye, st.t, st.rest, restFor(L, 'C'));
    else {
      const drift = (st.active.cyber - st.active.creative) * L.unit * 8;
      const breathe = 1 + 0.006 * Math.max(st.active.cyber, st.active.creative);
      camera.set(st.rest.s * breathe, st.rest.tx - drift, st.rest.ty);
    }
    const s = camera.state.s;
    // Close-up layouts: the oversized logo behind the face is pushed back (darker, lower contrast).
    const dof = smoothstep(1.4, 3, st.rest.s);
    const dofKey = dof.toFixed(2);
    if (els.logoLayer.dataset.dof !== dofKey) {
      els.logoLayer.dataset.dof = dofKey;
      els.logoLayer.style.filter = dof > 0.01 ? `brightness(${(1 - dof * 0.5).toFixed(2)}) contrast(${(1 - dof * 0.25).toFixed(2)})` : ''; // no blur filter: too costly on large layers
    }
    const fo = (Math.round(smoothstep(faceDetail.showFromScale * 0.9, faceDetail.showFromScale * 1.1, s) * 20) / 20).toFixed(2);
    if (faceImg.style.opacity !== fo) faceImg.style.opacity = fo; // quantised: avoids a repaint every frame

    // Layer handling along the journey.
    const m = Math.min(L.vw, L.vh);
    let hand = 0, through = 0;
    els.logoLayer.style.opacity = (1 - smoothstep(0.05, 0.3, st.eye ? st.t : 0)).toFixed(3);
    if (sol) {
      hand = smoothstep(IX.camera.portalHandover[0] * m, IX.camera.portalHandover[1] * m, sol.irisR);
      els.world.style.opacity = (1 - smoothstep(IX.camera.photoFade[0] * m, IX.camera.photoFade[1] * m, sol.irisR)).toFixed(3);
      through = progress(st.t, IX.camera.pupilRevealFrom, 1);
    } else els.world.style.opacity = '';

    // In-face eyes.
    const eyeStates = {};
    for (const side of SIDES) {
      const other = side === 'cyber' ? 'creative' : 'cyber';
      eyeStates[side] = {
        reveal: st.reveal[side], active: st.active[side], time, boost: boost(),
        alpha: (st.eye === side ? 1 - hand : 1) * (1 - 0.18 * st.active[other] * (1 - st.active[side])), // the other eye recedes a little
        onset: st.onset[side], parallax: st.parallax,
      };
    }
    eyes.render(eyeStates, s, (k) => camera.toScreen(L.eyes[k]), L.vw, L.vh);

    // Full-screen sharp iris + defocus vignette + "through the pupil" reveal.
    if (sol && hand > 0) {
      portal.style.opacity = 1;
      pctx.setTransform(portalDpr, 0, 0, portalDpr, 0, 0);
      pctx.clearRect(0, 0, L.vw, L.vh);
      const E = sol.screenEye, R = sol.irisR;
      const vig = smoothstep(0.06 * m, 0.3 * m, R);
      vignette.style.opacity = vig.toFixed(3);
      vignette.style.display = vig > 0.005 ? '' : 'none'; // no layer at all when invisible
      vignette.style.transform = `translate3d(${(E.x).toFixed(1)}px, ${(E.y).toFixed(1)}px, 0) scale(${(R / VIG_UNIT).toFixed(4)})`;
      const est = { reveal: 1, active: 1, time, alpha: hand, boost: boost(), through, portal: true, onset: 99, parallax: st.parallax };
      drawEye(pctx, st.eye, E.x, E.y, R, est, PC.eyes[st.eye].opening, eyes.photo[st.eye]);
      if (st.onPupil) st.onPupil(through > 0 ? { eye: st.eye, x: E.x, y: E.y, ...pupilShape(st.eye, E.x, E.y, R, est), through } : null);
    } else if (portal.style.opacity !== '0') {
      portal.style.opacity = 0;
      vignette.style.opacity = 0; vignette.style.display = 'none';
      pctx.clearRect(0, 0, portal.width, portal.height);
      if (st.onPupil) st.onPupil(null);
    }

    placeUi(L);

    const warp = sol ? { x: sol.screenEye.x, y: sol.screenEye.y, amount: smoothstep(0.15, 0.6, st.t) * (1 - smoothstep(0.75, 0.95, st.t)) } : null;
    background.render(time, { intensity: 1, smoke: 1 - (st.eye ? st.t : 0) * 0.8, warp });
    return true;
  }

  const labelW = {};
  /** Labels and hit targets follow the REST camera (they fade out during the journey). */
  function placeUi(L) {
    const R = st.rest;
    const scr = (p) => ({ x: R.tx + R.s * p.x, y: R.ty + R.s * p.y });
    const a = scr(L.eyes.creative), b = scr(L.eyes.cyber);
    const sep = Math.abs(b.x - a.x);
    const mid = (a.x + b.x) / 2;
    const size = Math.max(IX.touch.eyeHitRadiusPx, L.eyes.creative.r * R.s * 5);
    for (const side of SIDES) {
      const E = side === 'creative' ? a : b;
      // Non-overlapping hit regions: each stops at the midpoint between the eyes.
      const half = size / 2;
      let x0 = E.x - half, x1 = E.x + half;
      if (side === 'creative') x1 = Math.min(x1, mid - 1); else x0 = Math.max(x0, mid + 1);
      Object.assign(hits[side].style, {
        transform: `translate(${x0}px, ${E.y - half}px)`, width: `${Math.max(24, x1 - x0)}px`, height: `${size}px`,
      });
      if (L.landscape) {
        const portL = R.tx + R.s * L.portrait.x, portR = R.tx + R.s * (L.portrait.x + L.portrait.w);
        const gap = Math.max(sep * 1.15, 40);
        const lw = (labelW[side] = labelW[side] || labels[side].offsetWidth || 220) + 24;
        const x = side === 'creative'
          ? clamp(Math.min(portL - L.portrait.w * R.s * 0.02, a.x - gap), lw, L.vw)
          : clamp(Math.max(portR + L.portrait.w * R.s * 0.02, b.x + gap), 0, L.vw - lw);
        labels[side].style.setProperty('--x', `${x}px`);
        labels[side].style.setProperty('--y', `${E.y}px`);
      }
    }
  }

  /** Hide the eyes and UI so the full intro can replay from a clean scene. */
  function resetForIntro() {
    if (st.tween) st.tween.kill();
    resetJourney();
    st.rest = { s: 1, tx: 0, ty: 0 }; st.restT = 1;
    camera.reset();
    st.reveal.creative = st.reveal.cyber = 0;
    st.transforming = false;
    st.idleReady = false;
    ui.hidden = true;
    ui.classList.remove('is-ready');
    eyes.render({ creative: { reveal: 0 }, cyber: { reveal: 0 } });
  }

  relayout();

  return {
    tick, relayout, playTransformation, enterIdle, enter, returnFrom, prepareReturn, resetJourney, resetForIntro, select,
    setLayout, usePortraitForMaps, loadFaceDetail,
    set onArrive(fn) { st.onArrive = fn; },
    set onPupil(fn) { st.onPupil = fn; },
    get state() { return st; },
    get layoutKey() { return st.layoutKey; },
  };
}
