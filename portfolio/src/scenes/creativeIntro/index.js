/**
 * CREATIVE INTRO — TEMPORARY PLACEHOLDER
 *
 * The real video-editing intro is still in production. This module exposes the SAME
 * interface as the cyber intro (play / tick / skip / hide / resize), so the finished
 * animation can be dropped in here without touching the main intro, the home scene or the
 * cybersecurity experience. See docs/README.md → "Integrating the creative intro".
 *
 * For now it plays a 1.6 s warm light bloom seen through the opening lens aperture.
 */
import { fitCanvas, smoothstep, clamp } from '../../core/util.js';

export const CREATIVE_INTRO_DURATION = 1.6;

export function createCreativeIntro({ root }) {
  const canvas = root.querySelector('canvas');
  const g = canvas.getContext('2d');
  let w = 1, h = 1, dpr = 1, t = 0, running = false, onDone = null;

  function render(time) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = clamp(time / CREATIVE_INTRO_DURATION);
    // Seen first through the opening aperture: warm light that floods the frame,
    // then settles into the creative page's charcoal tone.
    const bloom = 1 - smoothstep(0.45, 1, k);
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
    gr.addColorStop(0, `rgba(255,246,230,${0.95 * bloom})`);
    gr.addColorStop(0.35, `rgba(200,190,175,${0.6 * bloom})`);
    gr.addColorStop(1, `rgba(27,29,34,1)`);
    g.fillStyle = '#121316';
    g.fillRect(0, 0, w, h);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  }

  return {
    resize(W, H) { w = W; h = H; dpr = fitCanvas(canvas, W, H, 1.75); },
    play(opts, done) {
      root.hidden = false; t = 0; running = true; onDone = done; render(0);
    },
    tick(dt) {
      if (!running) return;
      t += Math.min(dt, 0.25); // real elapsed time: slow devices keep the same timing
      render(t);
      if (t >= CREATIVE_INTRO_DURATION) { running = false; const cb = onDone; onDone = null; cb && cb(); }
    },
    skip() { if (running) { t = CREATIVE_INTRO_DURATION; this.tick(0); } },
    hide() { root.hidden = true; running = false; },
    get running() { return running; },
  };
}
