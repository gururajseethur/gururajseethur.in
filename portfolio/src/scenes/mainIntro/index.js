/**
 * MAIN INTRO CONDUCTOR
 * One clock (t, seconds) drives every stage. Stages render as pure functions of t, so:
 *   • Skip Intro = jump t to the end,
 *   • an orientation change mid-animation just re-lays out and continues from the same t,
 *   • ?t=14.5 in the URL (debug) freezes any frame for comparison with the reference video.
 */
import { mainIntro } from '../../config/mainIntro.js';
import { S } from '../../core/stateMachine.js';
import { createTerminal } from './terminal.js';
import { createLogoFormation } from './logoFormation.js';
import { createPortraitReveal } from './portraitReveal.js';
import { clamp, smoothstep } from '../../core/util.js';

export function createMainIntro(ctx) {
  const { els, getLayout, tier, assets, fx, background, machine } = ctx;
  const terminal = createTerminal(els.terminal);
  const logo = createLogoFormation({
    logoLayer: els.logoLayer, logo3d: els.logo3d, solid: els.logoSolid,
    wireCanvas: els.logoWire, sheen: els.logoSheen, getLayout, tier, logoImg: assets.logo,
  });
  const portrait = createPortraitReveal({ portraitImgEl: els.portraitImg, getLayout, tier, img: assets.portrait });

  let t = 0;
  let running = false;
  let frozen = false;
  let onDone = null;
  let reduced = false;

  function stateFor(time) {
    const M = mainIntro;
    if (time < M.boot.powerOff.end) return S.BOOT;
    if (time < M.logo.solidIn[0]) return S.LOGO_FORMATION;
    if (time < M.portrait.reveal[0]) return S.LOGO_REVEAL;
    return S.PORTRAIT_REVEAL;
  }

  /** Draw the complete intro scene for time `time`. */
  function render(time, wallClock) {
    terminal.render(time);
    logo.renderDom(time);
    portrait.renderDom(time);

    // Background: pure black during boot, atmosphere fades up as the logo forms.
    background.render(wallClock, {
      intensity: smoothstep(6.6, 11.5, time),
      smoke: smoothstep(8.5, 13.5, time),
    });

    const c = fx.ctx;
    fx.clear();
    logo.renderLight(c, time);
    logo.renderParticles(c, time);
    portrait.renderParticles(c, time);
  }

  /** Reduced-motion version: short cross-fades, no particles, no camera moves. */
  function renderReduced(time, wallClock) {
    const D = mainIntro.reducedMotionDuration;
    const k = clamp(time / D);
    // Show the final frame of each stage, faded in turn.
    els.terminal.style.visibility = 'hidden';
    logo.renderDom(mainIntro.totalDuration);
    portrait.renderDom(mainIntro.totalDuration);
    els.logoLayer.style.opacity = smoothstep(0, 0.4, k);
    els.portraitLayer.style.opacity = smoothstep(0.35, 0.8, k);
    background.render(wallClock, { intensity: smoothstep(0, 0.5, k), smoke: 1 });
    fx.clear();
  }

  function tick(dt, wallClock) {
    if (!running) return;
    // Visible elapsed time (paused on background tabs in main.js), so slow rendering
    // shows fewer frames while keeping the exact duration and choreography.
    if (!frozen) t += dt;
    const end = reduced ? mainIntro.reducedMotionDuration : mainIntro.totalDuration;
    if (reduced) renderReduced(t, wallClock);
    else {
      render(Math.min(t, end), wallClock);
      const st = stateFor(t);
      if (machine.state !== st && machine.inIntro()) machine.go(st);
    }
    if (t >= end && !frozen) finish();
  }

  function finish() {
    running = false;
    els.logoLayer.style.opacity = '';
    els.portraitLayer.style.opacity = '';
    els.terminal.style.visibility = 'hidden';
    fx.clear();
    // Lock in the exact final composition (this IS the homepage).
    logo.renderDom(mainIntro.totalDuration);
    portrait.renderDom(mainIntro.totalDuration);
    const cb = onDone; onDone = null;
    if (cb) cb();
  }

  return {
    /** Play from the start (or from `from` seconds, used by the debug ?t= parameter). */
    play({ from = 0, reducedMotion = false, freeze = false } = {}, done) {
      reduced = reducedMotion;
      t = from;
      frozen = freeze;
      onDone = done;
      running = true;
      if (!reduced) machine.go(stateFor(t));
    },
    tick,
    skip() { if (running) { t = reduced ? mainIntro.reducedMotionDuration : mainIntro.totalDuration; finish(); } },
    get running() { return running; },
    get time() { return t; },
    /** Put the scene straight into its final composition (direct visits, returning home). */
    showFinal() { finish(); },
    stateFor,
  };
}
