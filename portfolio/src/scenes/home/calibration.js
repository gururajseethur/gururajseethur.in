/**
 * DEVELOPMENT CALIBRATION MODE — open the site with  ?calibrate
 *
 *   Tab           switch eye (creative ↔ cyber)
 *   Arrow keys    move the iris centre (hold Shift for 10× steps)
 *   + / −         iris radius
 *   O             toggle the transformed-eye overlay on/off to compare with the photo
 *   C             copy the updated values (paste into src/config/portrait.js)
 *
 * Changes are live but temporary; nothing is saved until you paste them into the config.
 */
import { portrait as P } from '../../config/portrait.js';
import { openingPath } from './eyeArt.js';

export function createCalibration({ getLayout, camera, onChange }) {
  const cv = document.createElement('canvas');
  cv.className = 'calibration-overlay';
  const panel = document.createElement('pre');
  panel.className = 'calibration-panel';
  document.body.append(cv, panel);
  const g = cv.getContext('2d');
  let current = 'cyber';
  let overlay = true;

  function draw() {
    const L = getLayout();
    const dpr = window.devicePixelRatio || 1;
    cv.width = L.vw * dpr; cv.height = L.vh * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, L.vw, L.vh);
    for (const [key, e] of Object.entries(P.eyes)) {
      const E = camera.toScreen(L.eyes[key]);
      const r = L.eyes[key].r * camera.state.s;
      g.strokeStyle = key === current ? '#00ff88' : 'rgba(255,255,255,0.6)';
      g.lineWidth = 1;
      g.beginPath(); g.arc(E.x, E.y, r, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(E.x - r * 1.6, E.y); g.lineTo(E.x + r * 1.6, E.y); g.moveTo(E.x, E.y - r * 1.6); g.lineTo(E.x, E.y + r * 1.6); g.stroke();
      g.setLineDash([3, 3]);
      openingPath(g, E.x, E.y, r, e.opening); g.stroke();
      g.setLineDash([]);
    }
    const fmt = (e) => `{ x: ${e.x.toFixed(4)}, y: ${e.y.toFixed(4)}, r: ${e.r.toFixed(5)} }`;
    panel.textContent =
      `CALIBRATION — editing: ${current}\nTab switch · arrows move (Shift ×10) · +/− radius · O overlay · C copy\n\n` +
      `creative: ${fmt(P.eyes.creative)}\ncyber:    ${fmt(P.eyes.cyber)}`;
  }

  window.addEventListener('keydown', (ev) => {
    const e = P.eyes[current];
    const step = ev.shiftKey ? 10 : 1;
    let used = true;
    if (ev.key === 'Tab') current = current === 'cyber' ? 'creative' : 'cyber';
    else if (ev.key === 'ArrowLeft') e.x -= step / P.width;
    else if (ev.key === 'ArrowRight') e.x += step / P.width;
    else if (ev.key === 'ArrowUp') e.y -= step / P.height;
    else if (ev.key === 'ArrowDown') e.y += step / P.height;
    else if (ev.key === '+' || ev.key === '=') e.r += step / P.width;
    else if (ev.key === '-') e.r = Math.max(1 / P.width, e.r - step / P.width);
    else if (ev.key.toLowerCase() === 'o') { overlay = !overlay; document.documentElement.classList.toggle('calib-hide-eyes', !overlay); }
    else if (ev.key.toLowerCase() === 'c') {
      const txt = JSON.stringify({ creative: P.eyes.creative, cyber: P.eyes.cyber }, null, 2);
      navigator.clipboard?.writeText(txt).catch(() => {});
      console.info('[calibration] eyes =', txt);
    } else used = false;
    if (used) { ev.preventDefault(); ev.stopImmediatePropagation(); onChange(); }
  }, true);

  return { draw };
}
